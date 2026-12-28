// Languages a banner can be shown in. Keep in step with LANGUAGES in
// server/src/data/languages.js, which validates what gets saved.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'es', name: 'Spanish' },
  { code: 'hi', name: 'Hindi' },
];

export const LANGUAGE_NAMES = Object.fromEntries(LANGUAGES.map(({ code, name }) => [code, name]));

// What an older server (no `languages` in the settings) means: English only.
export const DEFAULT_LANGUAGES = { default: 'en', enabled: ['en'] };

// Banner text the Content tab doesn't edit, so the preview matches the live
// banner. Copy of UI_TEXT in server/public/banner.js — keep the two in step.
export const UI_TEXT = {
  en: { alwaysActive: 'Always Active', close: 'Close', poweredBy: 'Powered by {brand}' },
  fr: { alwaysActive: 'Toujours actif', close: 'Fermer', poweredBy: 'Propulsé par {brand}' },
  de: { alwaysActive: 'Immer aktiv', close: 'Schließen', poweredBy: 'Bereitgestellt von {brand}' },
  es: { alwaysActive: 'Siempre activo', close: 'Cerrar', poweredBy: 'Con la tecnología de {brand}' },
  hi: { alwaysActive: 'हमेशा सक्रिय', close: 'बंद करें', poweredBy: '{brand} द्वारा संचालित' },
};

// The default language's content with a translation laid over it, the way
// banner.js does it: a blank translated field shows the default text.
export function translateContent(content, translation) {
  if (!translation) return content;
  const result = { ...content };
  Object.entries(translation).forEach(([section, fields]) => {
    const written = Object.fromEntries(Object.entries(fields ?? {}).filter(([, value]) => value?.trim()));
    result[section] = { ...result[section], ...written };
  });
  return result;
}

// A category with its name and description in `lang` (default text where
// nothing has been translated).
export function translateCategory(category, lang) {
  const translation = category?.translations?.[lang];
  if (!translation) return category;
  return {
    ...category,
    label: translation.label?.trim() ? translation.label : category.label,
    description: translation.description?.trim() ? translation.description : category.description,
  };
}
