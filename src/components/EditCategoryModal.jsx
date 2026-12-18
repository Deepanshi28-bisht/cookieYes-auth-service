import { useState } from 'react';

export default function EditCategoryModal({ category, onCancel, onSave }) {
  const [name, setName] = useState(category?.label ?? '');
  const [description, setDescription] = useState(category?.description ?? '');

  const handleSave = () => {
    onSave({ ...category, label: name.trim(), description: description.trim() });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Edit Category</h2>

        <div className="form-group">
          <label htmlFor="category-name">
            Name <span className="required-mark">*</span>
          </label>
          <input
            type="text"
            id="category-name"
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
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="modal-footer">
          <button className="btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn-blue" onClick={handleSave} disabled={!name.trim() || !description.trim()}>
            Save draft
          </button>
        </div>
      </div>
    </div>
  );
}
