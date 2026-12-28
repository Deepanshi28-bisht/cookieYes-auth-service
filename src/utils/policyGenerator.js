// Builds a cookie policy page from what the site owner has already entered:
// their details (Cookie Policy tab) and their Cookie List. A pure function —
// data in, a complete HTML document out — so it's easy to test and the
// preview, "Copy HTML" and "Download" all use exactly the same output.
//
// Everything the owner typed is escaped: a cookie description containing
// <script> appears as text, never as markup.

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// '2026-12-24' → '24 December 2026'. Read from the text, not with Date, so
// the day can't shift with the reader's time zone. Anything else: as typed.
export function formatPolicyDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return value ?? '';
  const [, year, month, day] = match;
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

// The categories in their Cookie List order, each with its own cookies.
export function groupCookies(categories = [], cookies = []) {
  return [...categories]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((category) => ({
      ...category,
      cookies: cookies.filter((cookie) => String(cookie.category) === String(category._id)),
    }));
}

function cookieTable(cookies) {
  if (!cookies.length) return '<p class="empty">We do not currently use any cookies in this category.</p>';
  const rows = cookies
    .map(
      (cookie) =>
        '<tr>' +
        `<td data-label="Cookie">${escapeHtml(cookie.cookieId)}</td>` +
        `<td data-label="Domain">${escapeHtml(cookie.domain)}</td>` +
        `<td data-label="Duration">${escapeHtml(cookie.duration)}</td>` +
        `<td data-label="Description">${escapeHtml(cookie.description)}</td>` +
        '</tr>'
    )
    .join('\n');
  return (
    '<table>\n<thead><tr><th scope="col">Cookie</th><th scope="col">Domain</th>' +
    '<th scope="col">Duration</th><th scope="col">Description</th></tr></thead>\n' +
    `<tbody>\n${rows}\n</tbody>\n</table>`
  );
}

// Readable from 375 px up: on narrow screens each cookie becomes a small
// card (the column name comes from data-label), so nothing scrolls sideways.
const STYLES = `
  body { margin: 0; padding: 24px 16px; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1f2933; background: #fff; }
  main { max-width: 820px; margin: 0 auto; }
  h1 { font-size: 1.9rem; line-height: 1.25; margin: 0 0 4px; }
  h2 { font-size: 1.3rem; margin: 2em 0 .5em; }
  h3 { font-size: 1.05rem; margin: 1.6em 0 .3em; }
  .effective { color: #52606d; margin: 0 0 1.5em; }
  a { color: #1863dc; }
  table { width: 100%; border-collapse: collapse; margin: .6em 0 1.2em; font-size: .92rem; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border: 1px solid #d9e2ec; overflow-wrap: anywhere; }
  th { background: #f5f7fa; }
  .empty { color: #52606d; font-style: italic; }
  @media (max-width: 600px) {
    thead { display: none; }
    table, tbody, tr, td { display: block; width: 100%; box-sizing: border-box; }
    tr { border: 1px solid #d9e2ec; border-radius: 6px; margin-bottom: 12px; }
    td { border: 0; border-bottom: 1px solid #eef2f6; padding: 6px 10px; }
    td:last-child { border-bottom: 0; }
    td::before { content: attr(data-label); display: block; font-weight: 600; font-size: .8rem; color: #52606d; }
  }`;

/**
 * @param {object} input
 * @param {string} input.companyName
 * @param {string} input.contactEmail
 * @param {string} input.effectiveDate  'YYYY-MM-DD'
 * @param {string} [input.siteName]     shown in the intro, e.g. the site's name or domain
 * @param {Array}  input.categories     Cookie List categories: { _id, label, description, order }
 * @param {Array}  input.cookies        Cookie List cookies: { category, cookieId, domain, duration, description }
 * @returns {string} a complete HTML document
 */
export function generateCookiePolicy({ companyName, contactEmail, effectiveDate, siteName, categories = [], cookies = [] }) {
  const company = escapeHtml(companyName);
  const email = escapeHtml(contactEmail);
  const site = siteName ? escapeHtml(siteName) : 'our website';

  const categorySections = groupCookies(categories, cookies)
    .map(
      (category) =>
        `<h3>${escapeHtml(category.label)}</h3>\n` +
        (category.description ? `<p>${escapeHtml(category.description)}</p>\n` : '') +
        cookieTable(category.cookies)
    )
    .join('\n\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cookie Policy | ${company}</title>
<style>${STYLES}
</style>
</head>
<body>
<main>
<h1>Cookie Policy</h1>
<p class="effective">Effective date: ${escapeHtml(formatPolicyDate(effectiveDate))}</p>

<p>This Cookie Policy explains how ${company} uses cookies and similar technologies on ${site}, what they do, and the choices you have.</p>

<h2>What are cookies?</h2>
<p>Cookies are small text files that a website stores in your browser when you visit it. They let the website remember things about your visit, such as your preferences, and help it work properly. Some cookies are set by us (first-party cookies); others are set by the services we use, such as analytics or advertising providers (third-party cookies).</p>

<h2>How we use cookies</h2>
<p>We use cookies that are necessary for the website to work, and, only with your consent, cookies that provide extra features, help us understand how the website is used, measure its performance, or show you relevant advertising. Cookies we don't need for the website to work are not set until you allow them.</p>

<h2>The cookies we use</h2>
<p>Below are the cookies we use, grouped by category.</p>

${categorySections}

<h2>How to change your choice</h2>
<p>You can change or withdraw your consent at any time: <a href="#" data-cky-revisit>Change your cookie preferences</a>. You can also block or delete cookies in your browser settings, but some parts of the website may not work without them.</p>

<h2>Contact us</h2>
<p>If you have any questions about this Cookie Policy or how we use cookies, contact ${company} at <a href="mailto:${email}">${email}</a>.</p>
</main>
</body>
</html>
`;
}
