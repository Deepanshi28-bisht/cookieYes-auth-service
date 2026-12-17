import axiosClient from './axiosClient';

const base = (siteId) => `/sites/${siteId}/banner-settings`;

export const bannerSettingsApi = {
  // { layout, colors, content, general }
  getSettings: (siteId) => axiosClient.get(base(siteId)),
  getLayout: (siteId) => axiosClient.get(`${base(siteId)}/layout`),
  updateLayout: (siteId, layout) => axiosClient.put(`${base(siteId)}/layout`, layout),
  updateColors: (siteId, colors) => axiosClient.put(`${base(siteId)}/colors`, colors),
  updateContent: (siteId, content) => axiosClient.put(`${base(siteId)}/content`, content),
  updateGeneral: (siteId, general) => axiosClient.put(`${base(siteId)}/general`, general),
};
