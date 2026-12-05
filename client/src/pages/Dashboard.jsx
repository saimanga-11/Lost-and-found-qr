import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
        <button className="quiet-button" onClick={handleLogout} type="button">
          Log out
        </button>
      </header>

      <section className="dashboard-content">
        <p className="eyebrow">OWNER DASHBOARD</p>
        <h1>Welcome, {user.name}</h1>
        <p className="form-intro">Your items and found reports will appear here.</p>
      </section>
    </main>
  );
}