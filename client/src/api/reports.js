import { apiRequest } from './client.js';

export function listReports({ status, before, limit = 20 } = {}) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (status) query.set('status', status);
  if (before) query.set('before', before);
  return apiRequest(`/api/reports?${query}`);
}

export const getUnreadCount = () => apiRequest('/api/reports/unread-count');
export const updateReport = (id, status) => apiRequest(`/api/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const deleteReport = (id) => apiRequest(`/api/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
