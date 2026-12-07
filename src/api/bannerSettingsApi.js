import axiosClient from './axiosClient';

export const bannerSettingsApi = {
  // { layout, colors }
  getSettings: () => axiosClient.get('/banner-settings'),
  getLayout: () => axiosClient.get('/banner-settings/layout'),
  updateLayout: (layout) => axiosClient.put('/banner-settings/layout', layout),
  updateColors: (colors) => axiosClient.put('/banner-settings/colors', colors),
};
