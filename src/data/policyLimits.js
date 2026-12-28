// Limits for the Cookie Policy tab. Keep in step with COOKIE_POLICY_LIMITS in
// server/src/data/fieldLimits.js, which validates what gets saved.
export const COOKIE_POLICY_LIMITS = { companyName: 120, contactEmail: 254 };

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// The first problem with the form, or null when it can be saved.
export function findPolicyError({ companyName, contactEmail, effectiveDate }) {
  if (!companyName.trim()) return 'Enter your company name.';
  if (!contactEmail.trim()) return 'Enter a contact email.';
  if (!EMAIL.test(contactEmail.trim())) return 'Enter a valid contact email.';
  if (!DATE.test(effectiveDate)) return 'Choose the effective date.';
  return null;
}
