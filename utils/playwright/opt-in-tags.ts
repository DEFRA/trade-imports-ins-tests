type LeftOutTags = { profile?: string; alsoLeftOut?: string[] };

/**
 * With LEAVE_OUT_OPT_IN_TAGS=true, a grepInvert that leaves out the opt-in tags, the tags `profile` leaves out
 * and every tag in `alsoLeftOut`. Otherwise nothing.
 */
export const leavingOutOptInTags = ({ profile, alsoLeftOut = [] }: LeftOutTags = {}): { grepInvert?: RegExp } => {
  if (process.env.LEAVE_OUT_OPT_IN_TAGS !== 'true') {
    return {};
  }
  const optInTags = ['@a11y', '@active', '@dynamics', '@idm'];
  const tagsLeftOutByProfile: Record<string, string[]> = { security: ['@visual'] };
  const profileTags = (profile && tagsLeftOutByProfile[profile]) || [];
  return { grepInvert: new RegExp([...optInTags, ...profileTags, ...alsoLeftOut].join('|')) };
};
