#!/bin/sh
#
# PROFILE selects the test suite to run (case-sensitive, defaults to 'default').
# Allowed values, each running every domain:
#   default (or unset)  — the same as e2e
#   e2e                 — standard run via npm test
#   a11y                — accessibility suite via npm run test:a11y
#   dynamics            — checks against each domain's Dynamics instance via npm run test:dynamics;
#                         needs that domain's secrets (see README)
#   cross-browser       — the @cross-browser tests in Firefox, WebKit, an iPhone 17 and a Pixel 10 via npm run test:cross-browser
#   browserstack        — the @cross-browser and @ios tests on BrowserStack via npm run test:browserstack
#   security            — ZAP passive scan (broad e2e suite) via npm run test:security, safe to run routinely
#   security:active     — refused; the @active suite is destructive, so it only
#                         runs against the disposable docker-compose stack
#
# Or scoped to one domain's test directory (tests/<domain>/), as <domain>:<suite>:
#   domain — animals, admin, admin-animals, admin-animals-dlq, admin-plants, ins, plants
#   suite  — e2e, a11y, cross-browser, browserstack, security, security:active, dynamics (same behaviour as above)
# e.g. animals:a11y, ins:security, plants:e2e, animals:dynamics, animals:cross-browser, ins:browserstack

DOMAINS="animals admin admin-animals admin-animals-dlq admin-plants ins plants"

echo "run_id: $RUN_ID"

PROFILE="${PROFILE:-default}"
requested_profile="$PROFILE"
domain="${PROFILE%%:*}"
SUITE_PATH=""
case " $DOMAINS " in
  *" $domain "*)
    # The trailing slash matters: Playwright treats the path as a regex, so
    # tests/admin would also select tests/admin-animals.
    SUITE_PATH="tests/$domain/"
    if [ ! -d "$SUITE_PATH" ]; then
      echo "no test directory '$SUITE_PATH' for PROFILE '${requested_profile}'"
      exit 1
    fi
    # config/zap.ts keys off the bare suite (security / security:active), so
    # the domain prefix must not reach the Node side.
    case "${PROFILE#*:}" in
      e2e | a11y | cross-browser | browserstack | security | security:active | dynamics) export PROFILE="${PROFILE#*:}" ;;
      *) export PROFILE=invalid ;;
    esac
    ;;
esac

# ZAP substitutes these into automation-*.yaml from its own environment, so
# they are exported before zap.sh starts.
configure_zap_urls() {
  export ZAP_TRADE_IMPORTS_ANIMALS_FRONTEND_URL="https://trade-imports-animals-frontend.${ENVIRONMENT}.cdp-int.defra.cloud"
  export ZAP_TRADE_IMPORTS_INS_ADMINISTRATION_URL="https://trade-imports-ins-administration.${ENVIRONMENT}.cdp-int.defra.cloud"
  export ZAP_TRADE_IMPORTS_INS_FRONTEND_URL="https://trade-imports-ins-frontend.${ENVIRONMENT}.cdp-int.defra.cloud"
  export ZAP_TRADE_IMPORTS_ANIMALS_BACKEND_URL="https://trade-imports-animals-backend.${ENVIRONMENT}.cdp-int.defra.cloud"
  export ZAP_TRADE_IMPORTS_PLANTS_BACKEND_URL="https://trade-imports-plants-backend.${ENVIRONMENT}.cdp-int.defra.cloud"
  export ZAP_TRADE_IMPORTS_ADDRESS_BOOK_URL="https://trade-imports-address-book.${ENVIRONMENT}.cdp-int.defra.cloud"
}

# $1: title and heading, $2: explanation, $3: optional extra paragraph.
write_fallback_report_html() {
  title="$1"
  message="$2"
  links="$3"
  cat > "$REPORT_DIR/index.html" <<EOF
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${title}</title></head>
<body>
<h1>${title}</h1>
<p>${message}</p>
${links:+<p>${links}</p>}
</body>
</html>
EOF
}

is_prod_environment() {
  [ "$(echo "${ENVIRONMENT:-$PLAYWRIGHT_ENVIRONMENT}" | tr '[:upper:]' '[:lower:]')" = "prod" ]
}

wait_for_zap() {
  i=0
  while [ $i -lt 24 ]; do
    if curl --silent --output /dev/null --fail --max-time 5 \
      --header "X-ZAP-API-Key: $ZAP_API_KEY" \
      "http://127.0.0.1:${ZAP_PORT:-9095}/JSON/core/view/version/"; then
      return 0
    fi
    i=$((i + 1))
    sleep 5
  done
  return 1
}

run_specs_and_gate() {
  if npm run test:security ${SUITE_PATH:+-- "$SUITE_PATH"}; then
    export PLAYWRIGHT_OUTCOME=success
  else
    echo "npm run test:security exited $? before completing" >> FAILED
    export PLAYWRIGHT_OUTCOME=failure
  fi

  npm run _zap_run_and_gate || echo "npm run _zap_run_and_gate exited $? before completing" >> FAILED

  if [ ! -f "$REPORT_DIR/index.html" ]; then
    if [ -d playwright-report ]; then
      cp -r playwright-report "$REPORT_DIR/playwright-report"
      playwright_report_note="See <a href=\"playwright-report/index.html\">the Playwright report</a> for the specs, and <a href=\"zap-log.html\">zap.log</a> for ZAP's own diagnostics."
    else
      playwright_report_note="No Playwright report was generated. See <a href=\"zap-log.html\">zap.log</a> for ZAP's own diagnostics, and the run's own logs."
    fi
    write_fallback_report_html "Security scan — gate crashed" \
      "The ZAP gate stopped before it could write its report." \
      "$playwright_report_note"
  fi
}

publish_zap_log() {
  if [ -f "$HOME/.ZAP/zap.log" ]; then
    {
      echo '<!doctype html><meta charset="utf-8"><title>zap.log</title><pre>'
      sed -e 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g' "$HOME/.ZAP/zap.log"
      echo '</pre>'
    } > "$REPORT_DIR/zap-log.html"
  else
    echo "could not find ZAP's own log (zap.log) to publish into $REPORT_DIR"
  fi
}

run_security_profile() {
  configure_zap_urls

  export ZAP_API_KEY="$(node -e 'console.log(require("crypto").randomBytes(16).toString("hex"))')"
  export ZAP_PLAN_DIR="/app/zap"
  export REPORT_DIR="zap-report"
  if [ -n "$SUITE_PATH" ]; then
    export ZAP_SCOPE="$domain"
  fi

  # automation-*.yaml write their reports to /zap/wrk/zap-report.
  mkdir -p "$REPORT_DIR" /zap/wrk
  ln -sfn "$PWD/$REPORT_DIR" /zap/wrk/zap-report

  if [ "$PROFILE" = "security:active" ]; then
    echo "PROFILE=security:active is not supported on CDP; run it against the workspace docker-compose stack" >> FAILED
    write_fallback_report_html "Security scan — refused" \
      "security:active is destructive and only runs against the workspace docker-compose stack."
    return
  fi

  if is_prod_environment; then
    echo "PROFILE=$PROFILE refuses to scan prod" >> FAILED
    write_fallback_report_html "Security scan — refused" "The security scan never runs against prod."
    return
  fi

  # zap.sh passes only -Xmx through to the JVM; it reads other JVM options
  # from the first line of .ZAP_JVM.properties.
  mkdir -p "$HOME/.ZAP"
  echo '-XX:MaxRAMPercentage=50.0' > "$HOME/.ZAP/.ZAP_JVM.properties"
  ln -sfn "$PWD/$REPORT_DIR/zap.log" "$HOME/.ZAP/zap.log"

  # -silent: CDP has no internet route, so ZAP's update, news and telemetry
  # calls would stall.
  zap.sh -daemon -silent -host 127.0.0.1 -port "${ZAP_PORT:-9095}" \
    -config api.key="$ZAP_API_KEY" \
    -config api.addrs.addr.name=.* \
    -config api.addrs.addr.regex=true \
    -config anticsrf.tokens.token.name=crumb &
  zap_pid=$!

  if wait_for_zap; then
    run_specs_and_gate
  else
    echo "ZAP did not become ready before timing out" >> FAILED
    tail -n 50 "$HOME/.ZAP/zap.log"
    write_fallback_report_html "ZAP security scan — FAILED" \
      "ZAP did not become ready before timing out — no scan ran." \
      "See <a href=\"zap-log.html\">zap.log</a> for diagnostics."
  fi

  # zap.log is complete only once ZAP has exited.
  kill "$zap_pid" 2>/dev/null
  wait "$zap_pid" 2>/dev/null
  publish_zap_log

  rm -f "$REPORT_DIR/security-scan.json" "$REPORT_DIR/zap.log" "$REPORT_DIR/zap-log-run-start"
}

case "$PROFILE" in
  default | e2e)
    # Record a non-zero npm test exit in the FAILED marker: a run that dies
    # before Playwright starts must not report a pass.
    npm test ${SUITE_PATH:+-- "$SUITE_PATH"} || echo "npm test exited $? before completing" >> FAILED
    ;;
  a11y)
    npm run test:a11y ${SUITE_PATH:+-- "$SUITE_PATH"} || echo "npm run test:a11y exited $? before completing" >> FAILED
    ;;
  dynamics)
    npm run test:dynamics ${SUITE_PATH:+-- "$SUITE_PATH"} || echo "npm run test:dynamics exited $? before completing" >> FAILED
    ;;
  cross-browser)
    npm run test:cross-browser ${SUITE_PATH:+-- "$SUITE_PATH"} || echo "npm run test:cross-browser exited $? before completing" >> FAILED
    ;;
  browserstack)
    npm run test:browserstack ${SUITE_PATH:+-- "$SUITE_PATH"} || echo "npm run test:browserstack exited $? before completing" >> FAILED
    ;;
  security | security:active)
    run_security_profile
    ;;
  *)
    echo "unknown PROFILE: '${requested_profile}'. Allowed values: default, e2e, a11y, dynamics, cross-browser, browserstack, security, security:active (unset defaults to default), or <domain>:e2e|a11y|cross-browser|browserstack|security|security:active|dynamics for domain in: ${DOMAINS}."
    exit 1
    ;;
esac

# Security profiles publish zap-report/, whose index.html is the ZAP summary.
if [ "${REPORT_DIR:-playwright-report}" = "zap-report" ]; then
  ./bin/publish-tests.sh "$REPORT_DIR"
  publish_exit_code=$?
else
  npm run report:publish
  publish_exit_code=$?
fi

if [ $publish_exit_code -ne 0 ]; then
  echo "failed to publish test results"
  exit $publish_exit_code
fi

if [ -f FAILED ]; then
  echo "test suite failed"
  cat ./FAILED
  exit 1
fi

echo "test suite passed"
exit 0
