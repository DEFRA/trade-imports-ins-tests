const OPT_IN_TAGS = ['@a11y', '@active', '@dynamics', '@idm'];

/**
 * With LEAVE_OUT_OPT_IN_TAGS=true, a grepInvert that leaves out every spec carrying an opt-in tag,
 * `@visual` too under PROFILE=security, and any tag in `alsoLeftOut`. Otherwise nothing.
 */
export const leavingOutOptInTags = (alsoLeftOut: string[] = []): { grepInvert?: RegExp } => {
  if (process.env.LEAVE_OUT_OPT_IN_TAGS !== 'true') {
    return {};
  }
  const securityRunTags = process.env.PROFILE === 'security' ? ['@visual'] : [];
  return { grepInvert: new RegExp([...OPT_IN_TAGS, ...securityRunTags, ...alsoLeftOut].join('|')) };
};
