// Limits for the Content tab's fields. Keep in step with CONTENT_FIELDS in
// server/src/data/bannerContent.js, which validates what gets saved (and
// supplies the defaults — the dashboard always gets full content from the API).

export const TEXT_LIMITS = {
  notice: {
    title: 200,
    message: 2000,
    privacyLinkText: 80,
    acceptLabel: 60,
    rejectLabel: 60,
    customiseLabel: 60,
  },
  preference: { title: 200, overview: 3000, saveLabel: 60, showMoreLabel: 40, showLessLabel: 40 },
  cookieList: { cookieHeading: 40, durationHeading: 40, descriptionHeading: 40, emptyText: 120 },
  optOut: { linkLabel: 120, title: 200, description: 2000, cancelLabel: 60 },
  revisit: { hoverText: 60 },
};

// Names used in error messages, so "can't be empty" says which box.
export const SECTION_LABELS = {
  notice: 'Cookie Notice',
  preference: 'Preference Centre',
  cookieList: 'Cookie List',
  optOut: 'Do Not Sell (US State Laws)',
  revisit: 'Revisit Consent Button',
};
const FIELD_LABELS = {
  notice: {
    title: 'Title',
    message: 'Message',
    privacyLinkText: 'Privacy policy link text',
    privacyLinkUrl: 'Privacy policy URL',
    acceptLabel: '"Accept All" button label',
    rejectLabel: '"Reject All" button label',
    customiseLabel: '"Customise" button label',
  },
  preference: {
    title: 'Title',
    overview: 'Privacy overview',
    saveLabel: '"Save My Preferences" button',
    showMoreLabel: '"Show more" link',
    showLessLabel: '"Show less" link',
  },
  cookieList: {
    cookieHeading: '"Cookie" heading',
    durationHeading: '"Duration" heading',
    descriptionHeading: '"Description" heading',
    emptyText: 'Text when a category has no cookies',
  },
  optOut: {
    linkLabel: '"Do Not Sell" link and checkbox',
    title: 'Opt-out dialog title',
    description: 'Opt-out dialog description',
    cancelLabel: '"Cancel" button',
  },
  revisit: { hoverText: 'Text on hover' },
};

export const HTTP_URL = /^https?:\/\/[^\s<>"']+$/i;

export const CONSENT_TEMPLATES = [
  {
    value: 'gdpr',
    label: 'GDPR',
    description:
      'The selected template (opt-in banner) supports GDPR (EU & UK), LGPD (Brazil), PIPEDA (Canada), POPIA (South Africa) and nFADP (Switzerland). Visitors must accept before non-necessary cookies are set.',
  },
  {
    value: 'us',
    label: 'US State Laws',
    description:
      'The selected template (opt-out banner) supports CCPA/CPRA (California), VCDPA (Virginia), CPA (Colorado), CTDPA (Connecticut), & UCPA (Utah).',
  },
  {
    value: 'gdpr_us',
    label: 'GDPR & US State Laws',
    description:
      'Visitors in the US get the opt-out banner (US State Laws); everyone else gets the opt-in banner (GDPR).',
  },
];

// Who sees the banner. Keep in step with GEO_TARGETS in server/src/data/bannerContent.js.
export const GEO_TARGETS = [
  { value: 'worldwide', label: 'Worldwide' },
  { value: 'us', label: 'United States' },
  { value: 'countries', label: 'Select Countries' },
];

export const MIN_EXPIRY_DAYS = 1;
export const MAX_EXPIRY_DAYS = 3650;

// Returns the first problem with a content draft as
// { section, message } — section is the key of the part of the form to open —
// or null if it can be published.
export function findContentError(content) {
  const where = (section, key) => `"${FIELD_LABELS[section][key]}" in ${SECTION_LABELS[section]}`;
  for (const [section, fields] of Object.entries(TEXT_LIMITS)) {
    for (const [key, max] of Object.entries(fields)) {
      const value = (content?.[section]?.[key] ?? '').trim();
      if (!value) return { section, message: `${where(section, key)} can't be empty.` };
      if (value.length > max) return { section, message: `${where(section, key)} is too long (at most ${max} characters).` };
    }
  }
  const url = (content?.notice?.privacyLinkUrl ?? '').trim();
  if (url && !HTTP_URL.test(url)) {
    return { section: 'notice', message: `${where('notice', 'privacyLinkUrl')} must start with http:// or https://` };
  }
  const { acceptEnabled, rejectEnabled, customiseEnabled, closeButton } = content?.notice ?? {};
  if (!acceptEnabled && !rejectEnabled && !customiseEnabled && !closeButton) {
    return { section: 'notice', message: 'Keep at least one Cookie Notice button (or the close [X] button) turned on.' };
  }
  return null;
}
