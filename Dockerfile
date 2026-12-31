FROM zaproxy/zap-stable:2.17.0 AS zap

# Client Side Integration tries to create a Firefox profile on every daemon
# startup; this image never ships Firefox (only /zap gets copied below), so
# it fails every time — harmless but noisy. zap.sh -addonuninstall only
# writes state into ~/.ZAP, which isn't part of the final image and is fresh
# in every container anyway, so it doesn't stick. Deleting the add-on's
# bundled plugin file does: ZAP loads add-ons straight from /zap/plugin/*.zap
# at startup, and won't re-fetch a removed one via auto-update (confirmed —
# auto-update only updates add-ons that are already installed).
RUN rm -f /zap/plugin/client-alpha-*.zap

FROM eclipse-temurin:17.0.21.1_2-jre-jammy AS java

FROM amazon/aws-cli:2.44.8 AS aws-cli

FROM mcr.microsoft.com/playwright:v1.66.1-jammy

ENV TZ="Europe/London"
ENV CI=true

USER root

RUN apt-get update -qq \
    && apt-get install -qqy \
    curl \
    zip

ENV JAVA_HOME=/opt/java/openjdk
COPY --from=java $JAVA_HOME $JAVA_HOME
ENV PATH="${JAVA_HOME}/bin:${PATH}"

COPY --from=aws-cli /usr/local/aws-cli /usr/local/aws-cli
RUN ln -s /usr/local/aws-cli/v2/current/bin/aws /usr/local/bin/aws

# Only CDP runs these, so fail the image build if either copy is broken.
RUN java -version
RUN aws --version

# ZAP daemon for the security profile (see zap/README.md, entrypoint.sh) —
# reuses the same image already proven locally, rather than a second install
# mechanism.
COPY --from=zap --chown=pwuser:pwuser /zap /zap
ENV PATH="/zap:${PATH}"

WORKDIR /app

# Install Node dependencies from lockfile; skip lifecycle scripts for security.
# --engine-strict fails the build when the Playwright image's Node is older
# than package.json's engines.
COPY package*.json .npmrc ./
RUN npm ci --ignore-scripts --engine-strict

# Copy the rest of the project
COPY . .

# Use the non-root Playwright user provided by the base image
RUN chown -R pwuser:pwuser /app
USER pwuser

ENTRYPOINT [ "./entrypoint.sh" ]
