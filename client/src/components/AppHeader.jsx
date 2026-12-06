import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUnreadCount } from '../api/reports.js';
import { useAuth } from '../context/useAuth.js';

export default function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let latest = 0;
    async function refresh() {
      if (document.visibilityState !== 'visible') return;
      const requestId = ++latest;
      try {
        const result = await getUnreadCount();
        if (active && requestId === latest) { setCount(result.count); setError(false); }
      } catch {
        if (active && requestId === latest) setError(true);
      }
    }
    refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('reports:changed', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('reports:changed', refresh);
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="dashboard-header app-header">
      <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
      <nav className="header-nav" aria-label="Owner navigation">
        <Link to="/">Dashboard</Link>
        <Link to="/inbox">Inbox {count > 0 && <span className="unread-badge">{count}<span className="visually-hidden"> unread reports</span></span>}</Link>
      </nav>
      <div className="header-account"><span>{user.name}</span><button className="quiet-button" onClick={handleLogout} type="button">Log out</button></div>
      {error && <p className="header-error" role="status">Unread count unavailable.</p>}
    </header>
  );
}
