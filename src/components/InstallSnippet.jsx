import { useState } from 'react';

// Where banner.js is served from: the Express server, not this React app.
// Set VITE_API_ORIGIN in client/.env for staging/production.
const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

function getInstallSnippet(publicId) {
  return `<script src="${API_ORIGIN}/banner.js" data-site-id="${publicId}"></script>`;
}

// The <script> tag a site owner pastes into their website's <head>, with a
// copy button. Also shows the bare Site ID for anyone who only needs that.
export default function InstallSnippet({ site }) {
  const [copied, setCopied] = useState(null); // 'snippet' | 'id' | null
  const snippet = getInstallSnippet(site.publicId);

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
          <p>Paste this into the &lt;head&gt; of every page of your website.</p>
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
    </div>
  );
}
