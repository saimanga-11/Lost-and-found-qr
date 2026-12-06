import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  apiRequest,
  clearStoredToken,
  getStoredToken,
  storeToken,
} from '../api/client.js';
import { AuthContext } from './authContext.js';

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      navigate('/login', { replace: true });
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!getStoredToken()) {
        setLoading(false);
        return;
      }

      try {
        const result = await apiRequest('/api/auth/me');
        if (active) setUser(result.user);
      } catch (error) {
        if (active && error.status === 401) clearStoredToken();
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      token: null,
      body: JSON.stringify(credentials),
    });
    storeToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function register(details) {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      token: null,
      body: JSON.stringify(details),
    });
    storeToken(result.token);
    setUser(result.user);
    return result.user;
  }

  function logout() {
    clearStoredToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
