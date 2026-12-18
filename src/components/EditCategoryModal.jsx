import { useState } from 'react';
import Modal from './Modal';
import Alert from './Alert';
import { getErrorMessage } from '../utils/getErrorMessage';
import { CATEGORY_LIMITS } from '../data/fieldLimits';

// Renames a category or changes its description. onSave(category) is async
// and throws on failure; the error is shown here and the modal stays open.
export default function EditCategoryModal({ category, onCancel, onSave }) {
  const [name, setName] = useState(category?.label ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = name !== (category?.label ?? '') || description !== (category?.description ?? '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return; // a second click while saving does nothing
    setError('');
    setIsSaving(true);
    try {
      await onSave({ ...category, label: name.trim(), description: description.trim() });
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <Modal title="Edit category" as="form" onSubmit={handleSubmit} onClose={onCancel} busy={isSaving} dirty={isDirty}>
      <Alert message={error} />

      <div className="form-group">
        <label htmlFor="category-name">
          Name <span className="required-mark">*</span>
        </label>
        <input
          type="text"
          id="category-name"
          maxLength={CATEGORY_LIMITS.label}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="category-description">
          Description <span className="required-mark">*</span>
        </label>
        <textarea
          id="category-description"
          rows={6}
          maxLength={CATEGORY_LIMITS.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <p className="content-hint">Saving updates the banner on your website straight away.</p>

      <div className="modal-footer">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="btn-blue" disabled={!name.trim() || !description.trim() || isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </Modal>
  );
}
