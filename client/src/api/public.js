import { apiRequest } from './client.js';

export const getPublicTag = (tagId) => apiRequest(`/api/public/tags/${encodeURIComponent(tagId)}`, { public: true });
export const submitReport = (tagId, body) => apiRequest(`/api/public/tags/${encodeURIComponent(tagId)}/reports`, {
  method: 'POST',
  public: true,
  body: JSON.stringify(body),
});
