import { useState } from 'react';
import { sitesApi } from '../api/sitesApi';
import { consentLogsApi } from '../api/consentLogsApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import Modal from './Modal';
import Alert from './Alert';

// Confirms deleting a website. Says plainly that the consent log goes too —
// it's the owner's proof of consent — and offers to download it first.
// To delete, the user types the site's name (or domain), so a slip of the
// mouse can't do it. Calls onDeleted() once the server has deleted it.
export default function DeleteSiteModal({ site, onCancel, onDeleted }) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const confirmWord = site.domain || site.name;
  const confirmed = typed.trim().toLowerCase() === confirmWord.toLowerCase();

  const handleExport = async () => {
    setError('');
    setIsExporting(true);
    try {
      await consentLogsApi.exportCsv(site.id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!confirmed || isDeleting) return;
    setError('');
    setIsDeleting(true);
    try {
      await sitesApi.remove(site.id);
      onDeleted();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsDeleting(false);
    }
  };

  return (
    <Modal title={`Delete ${site.name}?`} as="form" onSubmit={handleSubmit} onClose={onCancel} busy={isDeleting} dirty={Boolean(typed)}>
      <Alert message={error} />

      <p>This permanently deletes, and can't be undone:</p>
      <ul className="delete-list">
        <li>its categories, cookies and banner settings</li>
        <li>
          <strong>its whole consent log</strong>, your record of what each visitor agreed to
        </li>
      </ul>
      <p>The banner also stops showing on {site.domain || 'the website'}.</p>

      <div className="delete-export">
        <span>Keep a copy of the consent log first?</span>
        <button type="button" className="btn-secondary" onClick={handleExport} disabled={isExporting}>
          {isExporting ? 'Downloading…' : 'Download consent log (CSV)'}
        </button>
      </div>

      <div className="form-group">
        <label htmlFor="delete-confirm">
          Type <strong>{confirmWord}</strong> to confirm
        </label>
        <input
          type="text"
          id="delete-confirm"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </div>

      <div className="modal-footer">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={isDeleting}>
          Cancel
        </button>
        <button type="submit" className="btn-danger-solid" disabled={!confirmed || isDeleting}>
          {isDeleting ? 'Deleting…' : 'Delete website'}
        </button>
      </div>
    </Modal>
  );
}
