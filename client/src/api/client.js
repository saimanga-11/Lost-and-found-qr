const TOKEN_KEY = 'lost-and-found-token';
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/+$/, '');

let memoryToken = null;

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) memoryToken = token;
    return token || memoryToken;
  } catch {
    return memoryToken;
  }
}

export function storeToken(token) {
  memoryToken = token;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    return;
  }
}

export function clearStoredToken() {
  memoryToken = null;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
}

export async function apiRequest(path, options = {}) {
  const { token: requestedToken, headers, public: isPublic = false, ...requestOptions } = options;
  const token = isPublic ? null : requestedToken === undefined ? getStoredToken() : requestedToken;
  const requestHeaders = new Headers(headers);

  if (requestOptions.body instanceof FormData) {
    requestHeaders.delete('Content-Type');
  } else if (requestOptions.body && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (isPublic) {
    requestHeaders.delete('Authorization');
  } else if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers: requestHeaders,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !isPublic) {
      clearStoredToken();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    const error = new Error(data?.message || 'Request failed');
    error.status = response.status;
    throw error;
  }

  return data;
}
