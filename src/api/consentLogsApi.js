import axiosClient from './axiosClient';

// filters: { page, limit, status, from, to, search } — empty values are dropped.
const clean = (filters) => Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null));

export const consentLogsApi = {
  // { logs, pagination: { page, limit, total, pages }, summary: { total, accepted, rejected, partial } }
  list: (siteId, filters = {}) => axiosClient.get(`/sites/${siteId}/consent-logs`, { params: clean(filters) }),

  // Fetched through axios (not a plain link) so the Bearer token is sent,
  // then handed to the browser as a file download.
  exportCsv: async (siteId, filters = {}) => {
    const response = await axiosClient.get(`/sites/${siteId}/consent-logs/export`, {
      params: clean(filters),
      responseType: 'blob',
    });
    const match = /filename="([^"]+)"/.exec(response.headers['content-disposition'] || '');
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = match ? match[1] : 'consent-log.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing the file.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
