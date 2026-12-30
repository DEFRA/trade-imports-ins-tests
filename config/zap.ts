/**
 * ZAP config for the security profiles. Every value has a default; the
 * environment overrides it.
 */

export const zapEnabled = process.env.PROFILE === 'security' || process.env.PROFILE === 'security:active';

export const zapApiKey = process.env.ZAP_API_KEY || 'local-dev-key';
export const zapPort = process.env.ZAP_PORT || '9095';

const zapPlanDir = process.env.ZAP_PLAN_DIR || '/zap/plan';

const isActiveProfile = process.env.PROFILE === 'security:active';

export const zapProfile: 'active' | 'passive' = isActiveProfile ? 'active' : 'passive';

// Must match the contexts of automation-active.yaml's activeScan jobs.
const ACTIVE_SCAN_BY_CONTEXT: Record<string, boolean> = {
  frontend: true,
  ins: true,
  admin: true,
  'animals-backend': false,
  'plants-backend': false,
  'address-book': false,
};

export const zapContexts = Object.keys(ACTIVE_SCAN_BY_CONTEXT);

export const activelyScannedContexts = zapContexts.filter((context) => ACTIVE_SCAN_BY_CONTEXT[context]);

const ZAP_SCOPE_CONTEXTS: Record<string, readonly string[]> = {
  animals: ['frontend', 'animals-backend'],
  admin: ['admin'],
  'admin-animals': ['admin'],
  'admin-animals-dlq': ['admin'],
  'admin-plants': ['admin'],
  ins: ['ins', 'address-book'],
  plants: ['plants-backend'],
};

export type ZapScope = { domain: string; contexts: readonly string[] };

/** The ZAP contexts of the domain ZAP_SCOPE names, or undefined when it is unset. */
export function resolveZapScope(): ZapScope | undefined {
  const domain = process.env.ZAP_SCOPE;
  if (!domain) return undefined;
  const contexts = ZAP_SCOPE_CONTEXTS[domain];
  if (!contexts) {
    throw new Error(`Unknown ZAP_SCOPE '${domain}'. Expected one of: ${Object.keys(ZAP_SCOPE_CONTEXTS).join(', ')}`);
  }
  return { domain, contexts };
}

export const zapAutomationPlan = `${zapPlanDir}/${isActiveProfile ? 'automation-active.yaml' : 'automation-passive.yaml'}`;

export const zapContextPlan = `${zapPlanDir}/automation-context.yaml`;
