// Maximum lengths for the Cookie List and site forms. Keep in step with
// server/src/data/fieldLimits.js, which enforces them.
export const CATEGORY_LIMITS = { label: 80, description: 1000 };
export const COOKIE_LIMITS = { cookieId: 120, domain: 255, duration: 60, scriptUrlPattern: 500, description: 1000 };
export const SITE_NAME_MAX = 80;
