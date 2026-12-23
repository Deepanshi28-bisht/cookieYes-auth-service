import { useState } from 'react';

// Where banner.js is served from: the Express server, not this React app.
// Set VITE_API_ORIGIN in client/.env for staging/production.
const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

// data-gcm="on" turns on Google Consent Mode in banner.js. It lives in the
// tag, not the API, because the default consent signal must be sent before
// any Google tag runs — and the API answers too late for that.
function getInstallSnippet(publicId, googleConsentMode) {
  const gcm = googleConsentMode ? ' data-gcm="on"' : '';
  return `<script src="${API_ORIGIN}/banner.js" data-site-id="${publicId}"${gcm}></script>`;
}

// The <script> tag a site owner pastes into their website's <head>, with a
// copy button. Also shows the bare Site ID for anyone who only needs that.
// googleConsentMode: the published General-tab setting.
export default function InstallSnippet({ site, googleConsentMode = false }) {
  const [copied, setCopied] = useState(null); // 'snippet' | 'id' | null
  const snippet = getInstallSnippet(site.publicId, googleConsentMode);

  const copy = async (text, which) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // Clipboard can be blocked (e.g. non-HTTPS); the text is still selectable.
    }
  };

  return (
    <div className="install-snippet">
      <div className="install-snippet-head">
        <div>
          <h3>Install the banner on {site.domain || site.name}</h3>
          <p>
            Paste this into the &lt;head&gt; of every page, <strong>above every other script</strong>, so it can hold
            back tracking scripts until the visitor agrees.
          </p>
        </div>
        <div className="site-id-box">
          <span className="site-id-label">Site ID</span>
          <code className="site-id-value">{site.publicId}</code>
          <button
            className="icon-button"
            title="Copy site ID"
            aria-label="Copy site ID"
            onClick={() => copy(site.publicId, 'id')}
          >
            {copied === 'id' ? '✓' : '⧉'}
          </button>
        </div>
      </div>
      <div className="install-snippet-code">
        <code>{snippet}</code>
        <button className="btn-secondary" onClick={() => copy(snippet, 'snippet')}>
          {copied === 'snippet' ? 'Copied' : 'Copy code'}
        </button>
      </div>
      {googleConsentMode && (
        <p className="install-snippet-note">
          Google Consent Mode is on, so this code includes <code>data-gcm="on"</code>. If your website still has the
          older code, replace it with this one.
        </p>
      )}
      <details className="install-help">
        <summary>How scripts are held back until consent</summary>
        <ol>
          <li>
            <strong>Tag a script with its category</strong> (most reliable). Change{' '}
            <code>{'<script src="https://www.googletagmanager.com/gtag/js">'}</code> to{' '}
            <code>{'<script type="text/plain" data-cky-category="analytics" src="https://www.googletagmanager.com/gtag/js">'}</code>
            . The banner runs it only once the visitor accepts that category. Inline scripts work the same way.
          </li>
          <li>
            <strong>Script URL Pattern</strong>: scripts added to the page later (by a tag manager or another
            script) whose address contains a cookie's pattern are held back too, until its category is accepted.
          </li>
          <li>
            <strong>On reject</strong>, the banner deletes the listed cookies of the refused categories. A Cookie ID
            ending in <code>*</code> (like <code>_ga_*</code>) matches every cookie that starts with it.
          </li>
          <li>
            Your own code can read the choice with <code>window.ckyConsent</code> and listen for the{' '}
            <code>cookieyes_consent_update</code> event.
          </li>
        </ol>
      </details>
    </div>
  );
}
