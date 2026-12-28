import axiosClient from './axiosClient';

const base = (siteId) => `/sites/${siteId}/banner-settings`;

export const bannerSettingsApi = {
  // { layout, colors, content, languages, translations, general }
  getSettings: (siteId) => axiosClient.get(base(siteId)),
  getLayout: (siteId) => axiosClient.get(`${base(siteId)}/layout`),
  updateLayout: (siteId, layout) => axiosClient.put(`${base(siteId)}/layout`, layout),
  updateColors: (siteId, colors) => axiosClient.put(`${base(siteId)}/colors`, colors),
  updateContent: (siteId, content) => axiosClient.put(`${base(siteId)}/content`, content),
  // One non-default language's text: { notice: { title, … }, … }. Blank = use the default text.
  updateTranslation: (siteId, lang, translation) => axiosClient.put(`${base(siteId)}/content/${lang}`, translation),
  // { default: 'en', enabled: ['en', 'fr'] } — saved straight away, not part of a draft.
  updateLanguages: (siteId, languages) => axiosClient.put(`${base(siteId)}/languages`, languages),
  updateGeneral: (siteId, general) => axiosClient.put(`${base(siteId)}/general`, general),
};
