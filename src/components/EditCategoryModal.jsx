import { useState } from 'react';
import Modal from './Modal';
import Alert from './Alert';
import { getErrorMessage } from '../utils/getErrorMessage';
import { CATEGORY_LIMITS } from '../data/fieldLimits';
import { DEFAULT_LANGUAGES, LANGUAGE_NAMES } from '../data/languages';

// { fr: { label, description }, … } for the given languages, '' where nothing is written.
function translationsFor(category, codes) {
  return Object.fromEntries(
    codes.map((code) => [
      code,
      {
        label: category?.translations?.[code]?.label ?? '',
        description: category?.translations?.[code]?.description ?? '',
      },
    ])
  );
}

// Renames a category or changes its description, in the default language
// and in each other language the banner offers. onSave(category) is async
// and throws on failure; the error is shown here and the modal stays open.
export default function EditCategoryModal({ category, languages = DEFAULT_LANGUAGES, onCancel, onSave }) {
  const otherLangs = languages.enabled.filter((code) => code !== languages.default);
  const [name, setName] = useState(category?.label ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [translations, setTranslations] = useState(() => translationsFor(category, otherLangs));
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    name !== (category?.label ?? '') ||
    description !== (category?.description ?? '') ||
    JSON.stringify(translations) !== JSON.stringify(translationsFor(category, otherLangs));

  const updateTranslation = (code, field, value) =>
    setTranslations((current) => ({ ...current, [code]: { ...current[code], [field]: value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return; // a second click while saving does nothing
    setError('');
    setIsSaving(true);
    try {
      const trimmed = Object.fromEntries(
        Object.entries(translations).map(([code, t]) => [code, { label: t.label.trim(), description: t.description.trim() }])
      );
      await onSave({
        ...category,
        label: name.trim(),
        description: description.trim(),
        // Left out when the banner has only one language.
        ...(otherLangs.length > 0 && { translations: trimmed }),
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  const defaultName = LANGUAGE_NAMES[languages.default];

  return (
    <Modal title="Edit category" as="form" onSubmit={handleSubmit} onClose={onCancel} busy={isSaving} dirty={isDirty}>
      <Alert message={error} />

      <div className="form-group">
        <label htmlFor="category-name">
          Name{otherLangs.length > 0 && ` (${defaultName})`} <span className="required-mark">*</span>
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
          Description{otherLangs.length > 0 && ` (${defaultName})`} <span className="required-mark">*</span>
        </label>
        <textarea
          id="category-description"
          rows={6}
          maxLength={CATEGORY_LIMITS.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {otherLangs.map((code) => (
        <fieldset key={code} className="colour-group">
          <legend>{LANGUAGE_NAMES[code]}</legend>
          <div className="form-group">
            <label htmlFor={`category-name-${code}`}>Name</label>
            <input
              type="text"
              id={`category-name-${code}`}
              maxLength={CATEGORY_LIMITS.label}
              placeholder={name}
              value={translations[code]?.label ?? ''}
              onChange={(e) => updateTranslation(code, 'label', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor={`category-description-${code}`}>Description</label>
            <textarea
              id={`category-description-${code}`}
              rows={4}
              maxLength={CATEGORY_LIMITS.description}
              placeholder={description}
              value={translations[code]?.description ?? ''}
              onChange={(e) => updateTranslation(code, 'description', e.target.value)}
            />
          </div>
        </fieldset>
      ))}
      {otherLangs.length > 0 && (
        <p className="content-hint">Leave a translation empty to show the {defaultName} text.</p>
      )}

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
