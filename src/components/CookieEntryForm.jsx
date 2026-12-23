import { useState } from 'react';
import Modal from './Modal';
import Alert from './Alert';
import { getErrorMessage } from '../utils/getErrorMessage';
import { COOKIE_LIMITS } from '../data/fieldLimits';

const EMPTY = { cookieId: '', domain: '', duration: '', scriptUrlPattern: '', description: '' };

// Adds a cookie, or edits one when `cookie` is given. When editing, the
// category can be changed too (moves the cookie). onSave(payload) is async
// and throws on failure; the server's message (e.g. "already in your list")
// is shown here and the modal stays open.
export default function CookieModal({ cookie, categoryId, categories, onCancel, onSave }) {
  const isEdit = Boolean(cookie);
  const initial = {
    category: cookie?.category ?? categoryId,
    ...EMPTY,
    ...(cookie && {
      cookieId: cookie.cookieId,
      domain: cookie.domain,
      duration: cookie.duration,
      scriptUrlPattern: cookie.scriptUrlPattern ?? '',
      description: cookie.description,
    }),
  };
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const set = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }));
  const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v).trim()]));
  const canSave = trimmed.cookieId && trimmed.domain && trimmed.duration && trimmed.description;
  const isDirty = Object.keys(form).some((k) => form[k] !== initial[k]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave || isSaving) return; // blocks double submits
    setError('');
    setIsSaving(true);
    try {
      await onSave(trimmed);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  const textInput = (field, label, placeholder, required = true) => (
    <div className="form-group">
      <label htmlFor={`cookie-${field}`}>
        {label} {required && <span className="required-mark">*</span>}
      </label>
      <input
        type="text"
        id={`cookie-${field}`}
        placeholder={placeholder}
        maxLength={COOKIE_LIMITS[field]}
        value={form[field]}
        onChange={set(field)}
      />
    </div>
  );

  return (
    <Modal
      title={isEdit ? 'Edit cookie' : 'Add cookie'}
      as="form"
      onSubmit={handleSubmit}
      onClose={onCancel}
      busy={isSaving}
      dirty={isDirty}
    >
      <Alert message={error} />

      <div className="form-row">
        {textInput('cookieId', 'Cookie ID', 'e.g. _ga or _ga_*')}
        {textInput('domain', 'Domain', 'e.g. .example.com')}
      </div>

      <div className="form-row">
        {textInput('duration', 'Duration', 'e.g. 1 year')}
        {isEdit && categories?.length > 0 && (
          <div className="form-group">
            <label htmlFor="cookie-category">Category</label>
            <select id="cookie-category" className="form-select" value={form.category} onChange={set('category')}>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="cookie-scriptUrlPattern">Script URL Pattern</label>
        <input
          type="text"
          id="cookie-scriptUrlPattern"
          placeholder="e.g. google-analytics.com"
          maxLength={COOKIE_LIMITS.scriptUrlPattern}
          value={form.scriptUrlPattern}
          onChange={set('scriptUrlPattern')}
        />
        <div className="hint-box">
          <ul>
            <li>
              The banner holds back any script whose address contains this text until the visitor accepts this
              cookie's category.
            </li>
            <li>Adding your own website's address here would block your own scripts.</li>
            <li>
              For <code>&lt;script async src="https://www.google-analytics.com/analytics.js"&gt;</code>, use{' '}
              <strong>google-analytics.com</strong>.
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
          maxLength={COOKIE_LIMITS.description}
          value={form.description}
          onChange={set('description')}
        />
      </div>

      <p className="content-hint">Saving updates the banner on your website straight away.</p>

      <div className="modal-footer">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="btn-blue" disabled={!canSave || isSaving}>
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add cookie'}
        </button>
      </div>
    </Modal>
  );
}
