import { apiRequest } from './client.js';

export const listItems = () => apiRequest('/api/items');
export const getItem = (id) => apiRequest(`/api/items/${encodeURIComponent(id)}`);
export const getItemQr = (id) => apiRequest(`/api/items/${encodeURIComponent(id)}/qr`);
export const createItem = (body) => apiRequest('/api/items', { method: 'POST', body });
export const updateItem = (id, body) => apiRequest(`/api/items/${encodeURIComponent(id)}`, { method: 'PATCH', body });
export const deleteItem = (id) => apiRequest(`/api/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
