import { useState } from 'react';
import { sitesApi } from '../api/sitesApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import { SITE_NAME_MAX } from '../data/fieldLimits';
import Modal from './Modal';
import Alert from './Alert';

// Adds a website, or edits one when `site` is given (name and URL). The
// server normalises the URL and answers 400 / 409 with a message ("Enter a
// full domain…", "You have already added this website") shown as-is.
// Calls onSaved(site) with what the server stored.
export default function SiteModal({ site, onCancel, onSaved }) {
  const isEdit = Boolean(site);
  const initialUrl = site?.url || site?.domain || '';
  const initialName = site?.name || '';
  const [url, setUrl] = useState(initialUrl);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = url !== initialUrl || name !== initialName;
  const canSave = url.trim() && (!isEdit || (name.trim() && isDirty));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave || isSaving) return;
    setError('');
    setIsSaving(true);
    try {
      const { data } = isEdit
        ? await sitesApi.update(site.id, {
            name: name.trim(),
            // Only send the URL when it changed, so an untouched one is never re-checked.
            ...(url.trim() !== initialUrl ? { url: url.trim() } : {}),
          })
        : await sitesApi.create({ url: url.trim(), name: name.trim() || undefined });
      const saved = data?.data?.site;
      if (!saved?.id) throw new Error('Unexpected response from the server');
      onSaved(saved);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit website' : 'Add a website'}
      as="form"
      onSubmit={handleSubmit}
      onClose={onCancel}
      busy={isSaving}
      dirty={isDirty}
    >
      <Alert message={error} />

      <div className="form-group">
        <label htmlFor="site-url">
          Website URL <span className="required-mark">*</span>
        </label>
        <input
          type="text"
          id="site-url"
          placeholder="shop.example.com"
          autoComplete="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        {isEdit && (
          <p className="content-hint">
            {site.domain
              ? 'The banner only loads on this domain and its subdomains. Your Site ID and install code stay the same.'
              : 'This site has no domain yet, so its banner loads on any website. Add one to lock it to yours.'}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="site-name">
          Name {isEdit && <span className="required-mark">*</span>}
        </label>
        <input
          type="text"
          id="site-name"
          placeholder={isEdit ? '' : 'Defaults to the domain'}
          maxLength={SITE_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="modal-footer">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="btn-blue" disabled={!canSave || isSaving}>
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add website'}
        </button>
      </div>
    </Modal>
  );
}
