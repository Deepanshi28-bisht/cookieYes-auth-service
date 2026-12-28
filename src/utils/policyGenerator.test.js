// Unit tests for the cookie policy generator. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, formatPolicyDate, generateCookiePolicy, groupCookies } from './policyGenerator.js';

const categories = [
  { _id: 'c2', key: 'analytics', label: 'Analytics', description: 'How visitors use the site.', order: 2 },
  { _id: 'c1', key: 'necessary', label: 'Necessary', description: 'Needed for the site to work.', order: 1 },
  { _id: 'c3', key: 'advertisement', label: 'Advertisement', description: 'Relevant ads.', order: 3 },
];
const cookies = [
  { _id: 'k1', category: 'c2', cookieId: '_ga', domain: '.shop.test', duration: '2 years', description: 'Google Analytics visitor id.' },
  { _id: 'k2', category: 'c1', cookieId: 'cky_consent', domain: 'shop.test', duration: '1 year', description: 'Remembers your consent.' },
  { _id: 'k3', category: 'c2', cookieId: '_gid', domain: '.shop.test', duration: '1 day', description: 'Google Analytics session.' },
];
const input = { companyName: 'Acme Ltd', contactEmail: 'privacy@acme.test', effectiveDate: '2026-12-24', siteName: 'shop.test', categories, cookies };

test('returns a complete HTML document', () => {
  const html = generateCookiePolicy(input);
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<\/html>\s*$/);
  assert.match(html, /<title>Cookie Policy \| Acme Ltd<\/title>/);
});

test('has every section the ticket lists', () => {
  const html = generateCookiePolicy(input);
  for (const heading of ['What are cookies?', 'How we use cookies', 'The cookies we use', 'How to change your choice', 'Contact us']) {
    assert.ok(html.includes(`<h2>${heading}</h2>`), `missing section: ${heading}`);
  }
});

test('lists every cookie under its own category, in Cookie List order', () => {
  const html = generateCookiePolicy(input);
  const necessary = html.indexOf('<h3>Necessary</h3>');
  const analytics = html.indexOf('<h3>Analytics</h3>');
  const advertisement = html.indexOf('<h3>Advertisement</h3>');
  assert.ok(necessary > 0 && necessary < analytics && analytics < advertisement, 'categories out of order');

  const inSection = (from, to, text) => html.slice(from, to).includes(text);
  assert.ok(inSection(necessary, analytics, '>cky_consent<'));
  assert.ok(inSection(analytics, advertisement, '>_ga<'));
  assert.ok(inSection(analytics, advertisement, '>_gid<'));
  assert.ok(!inSection(necessary, analytics, '>_ga<'), '_ga listed under the wrong category');
  for (const value of ['.shop.test', '2 years', 'Google Analytics visitor id.']) assert.ok(html.includes(value));
});

test('a category with no cookies says so instead of an empty table', () => {
  const html = generateCookiePolicy(input);
  const advertisement = html.slice(html.indexOf('<h3>Advertisement</h3>'), html.indexOf('<h2>How to change your choice</h2>'));
  assert.ok(advertisement.includes('We do not currently use any cookies in this category.'));
  assert.ok(!advertisement.includes('<table>'));
});

test('escapes everything the owner typed', () => {
  const html = generateCookiePolicy({
    ...input,
    companyName: 'Evil <b>Co</b> & "Sons"',
    contactEmail: 'a"onmouseover="alert(1)@x.test',
    categories: [{ _id: 'c1', label: '<img src=x onerror=alert(1)>', description: "It's <i>fine</i>", order: 1 }],
    cookies: [{ category: 'c1', cookieId: '<svg/onload=alert(1)>', domain: 'x', duration: 'y', description: '<script>alert("xss")</script>' }],
  });
  assert.ok(!html.includes('<script>alert'), 'raw <script> in output');
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<svg/onload'));
  assert.ok(html.includes('Evil &lt;b&gt;Co&lt;/b&gt; &amp; &quot;Sons&quot;'));
  assert.ok(!html.includes('"onmouseover="'), 'email broke out of the href attribute');
  assert.ok(html.includes('It&#39;s &lt;i&gt;fine&lt;/i&gt;'));
});

test('the preferences link uses data-cky-revisit', () => {
  assert.match(generateCookiePolicy(input), /<a href="#" data-cky-revisit>Change your cookie preferences<\/a>/);
});

test('contact section has a mailto link and the effective date is readable', () => {
  const html = generateCookiePolicy(input);
  assert.ok(html.includes('<a href="mailto:privacy@acme.test">privacy@acme.test</a>'));
  assert.ok(html.includes('Effective date: 24 December 2026'));
});

test('works with no categories or cookies at all', () => {
  const html = generateCookiePolicy({ ...input, categories: [], cookies: [] });
  assert.match(html, /<h2>The cookies we use<\/h2>/);
  assert.match(html, /<\/html>\s*$/);
});

test('formatPolicyDate reads the text, not a Date (no time-zone shift)', () => {
  assert.equal(formatPolicyDate('2026-01-01'), '1 January 2026');
  assert.equal(formatPolicyDate('2026-12-31'), '31 December 2026');
  assert.equal(formatPolicyDate(''), '');
  assert.equal(formatPolicyDate('soon'), 'soon');
});

test('groupCookies keeps order and matches ids given as strings or objects', () => {
  const groups = groupCookies(categories, [{ category: { toString: () => 'c3' }, cookieId: 'ad' }]);
  assert.deepEqual(groups.map((g) => g.label), ['Necessary', 'Analytics', 'Advertisement']);
  assert.equal(groups[2].cookies.length, 1);
});

test('escapeHtml handles null and numbers', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(5), '5');
});
