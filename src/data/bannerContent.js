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

export const HTTP_URL = /^https?:\/\/[^\s<>"']+$/i;

export const CONSENT_TEMPLATES = [
  {
    value: 'gdpr',
    label: 'GDPR',
    description: 'Opt-in. Visitors must accept before non-necessary cookies are set. Shows Accept / Reject.',
  },
  {
    value: 'us',
    label: 'US State Laws',
    description:
      'Opt-out. Cookies are allowed by default; visitors can use the "Do Not Sell or Share My Personal Information" link.',
  },
  {
    value: 'gdpr_us',
    label: 'GDPR & US State Laws',
    description: 'US visitors get the opt-out banner, everyone else the GDPR banner.',
  },
];

export const MIN_EXPIRY_DAYS = 1;
export const MAX_EXPIRY_DAYS = 3650;

// Returns the first problem with a content draft, or null if it can be published.
export function findContentError(content) {
  for (const [section, fields] of Object.entries(TEXT_LIMITS)) {
    for (const [key, max] of Object.entries(fields)) {
      const value = content[section][key].trim();
      if (!value) return `Some text is empty — every label and message needs some text.`;
      if (value.length > max) return `One of the texts is too long (at most ${max} characters).`;
    }
  }
  const url = content.notice.privacyLinkUrl.trim();
  if (url && !HTTP_URL.test(url)) return 'The privacy policy URL must start with http:// or https://';
  const { acceptEnabled, rejectEnabled, customiseEnabled, closeButton } = content.notice;
  if (!acceptEnabled && !rejectEnabled && !customiseEnabled && !closeButton) {
    return 'Keep at least one cookie notice button (or the close [X] button) enabled.';
  }
  return null;
}
