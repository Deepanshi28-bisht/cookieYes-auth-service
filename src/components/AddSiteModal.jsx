import { useState } from 'react';
import { sitesApi } from '../api/sitesApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import Alert from './Alert';

// Asks for a website URL (and an optional name) and creates the site.
// The server normalises the URL and answers 400 / 409 with a message
// ("Enter a full domain…", "You have already added this website") that
// we show as-is. Calls onCreated(site) on success.
export default function AddSiteModal({ onCancel, onCreated }) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      const { data } = await sitesApi.create({ url: url.trim(), name: name.trim() || undefined });
      const site = data?.data?.site;
      if (!site?.id) throw new Error('Unexpected response from the server');
      onCreated(site);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <form className="modal-box" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2 className="modal-title">Add a website</h2>

        <Alert message={error} />

        <div className="form-group">
          <label htmlFor="site-url">
            Website URL <span className="required-mark">*</span>
          </label>
          <input
            type="text"
            id="site-url"
            placeholder="shop.example.com"
            autoFocus
            autoComplete="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="site-name">Name</label>
          <input
            type="text"
            id="site-name"
            placeholder="Defaults to the domain"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn-blue" disabled={!url.trim() || isSaving}>
            {isSaving ? 'Adding…' : 'Add website'}
          </button>
        </div>
      </form>
    </div>
  );
}
