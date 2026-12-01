import { useState } from 'react';

export default function AddCookieModal({ categoryId, onCancel, onSave }) {
  const [cookieId, setCookieId] = useState('');
  const [domain, setDomain] = useState('');
  const [duration, setDuration] = useState('');
  const [scriptUrlPattern, setScriptUrlPattern] = useState('');
  const [description, setDescription] = useState('');

  const canSave = cookieId.trim() && domain.trim() && duration.trim() && description.trim();

  const handleSave = () => {
    onSave({
      category: categoryId,
      cookieId: cookieId.trim(),
      domain: domain.trim(),
      duration: duration.trim(),
      scriptUrlPattern: scriptUrlPattern.trim(),
      description: description.trim(),
    });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Add Cookie</h2>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cookie-id">
              Cookie ID <span className="required-mark">*</span>
            </label>
            <input
              type="text"
              id="cookie-id"
              placeholder="Cookie ID"
              value={cookieId}
              onChange={(e) => setCookieId(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="cookie-domain">
              Domain <span className="required-mark">*</span>
            </label>
            <input
              type="text"
              id="cookie-domain"
              placeholder="Domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cookie-duration">
            Duration <span className="required-mark">*</span>
          </label>
          <input
            type="text"
            id="cookie-duration"
            placeholder="Duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="cookie-script-url">Script URL Pattern</label>
          <input
            type="text"
            id="cookie-script-url"
            placeholder="Eg: google-analytics.com"
            value={scriptUrlPattern}
            onChange={(e) => setScriptUrlPattern(e.target.value)}
          />
          <div className="hint-box">
            <ul>
              <li>Adding your website URL as the script URL pattern may disrupt your website's functionality.</li>
              <li>
                If the third-party script that sets this cookie is{' '}
                <code>&lt;script async src="https://www.google-analytics.com/analytics.js"&gt;</code>, then you can
                specify its "Script URL Pattern" as <strong>google-analytics.com</strong>
              </li>
            </ul>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cookie-description">
            Description <span className="required-mark">*</span>
          </label>
          <textarea
            id="cookie-description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="modal-footer">
          <button className="btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn-blue" onClick={handleSave} disabled={!canSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
