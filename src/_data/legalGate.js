// Legal-gate feature flags for the 2027-01 remediation sprint.
// Holds stay reversible: flip a flag rather than deleting content or IDs.
export default {
  // Prefer no nonessential tracker until Accept (Consent Mode v2 defaults denied).
  gateAnalyticsUntilConsent: true,
  // AdSense loader stays detached until account approval; keep the publisher id.
  adsenseDetached: true,
  LEGAL_HOLD_ADSENSE: true,
  // Require announced | reported | confirmed on published stories.
  requireVerificationStatus: true,
  // Require disclaimer: financial when the story states price, range, or incentive figures.
  requireFinancialDisclaimerForClaims: true,
  // Show source age next to each sourced date.
  showSourceAge: true,
};
