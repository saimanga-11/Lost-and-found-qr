import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../api/client.js';
import { deleteItem, listItems, updateItem } from '../api/items.js';
import { useAuth } from '../context/useAuth.js';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => {
    let active = true;
    listItems().then((result) => {
      if (active) setItems(result.items);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  async function changeStatus(item, status) {
    if (busyId) return;
    setBusyId(item._id);
    setError('');
    const body = new FormData();
    body.append('status', status);
    try {
      const result = await updateItem(item._id, body);
      setItems((current) => current.map((entry) => entry._id === item._id ? result.item : entry));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    if (busyId) return;
    setBusyId(id);
    setError('');
    try {
      await deleteItem(id);
      setItems((current) => current.filter((item) => item._id !== id));
      setConfirmId(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
        <button className="quiet-button" onClick={handleLogout} type="button">Log out</button>
      </header>
      <section className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">OWNER DASHBOARD</p>
            <h1>Welcome, {user.name}</h1>
            <p className="form-intro">Manage your registered items here.</p>
          </div>
          <Link className="primary-button button-link" to="/items/new">Add item</Link>
        </div>
        {loading && <p className="form-intro" aria-live="polite">Loading items...</p>}
        {error && <p className="form-error dashboard-error" role="alert">{error}</p>}
        {!loading && !error && items.length === 0 && <p className="empty-state">You haven’t added any items yet. Add one to get started.</p>}
        {!loading && items.length > 0 && (
          <div className="item-grid">
            {items.map((item) => (
              <article className="item-card" key={item._id}>
                {item.photoUrl ? <img className="item-photo" src={`${API_BASE_URL}${item.photoUrl}`} alt="" /> : <div className="item-photo photo-placeholder">No photo</div>}
                <div className="item-card-body">
                  <div className="item-card-heading"><h2>{item.name}</h2><span className={`status-badge status-${item.status}`}>{item.status}</span></div>
                  <p className="item-meta">{item.type} · Added {new Date(item.createdAt).toLocaleDateString()}</p>
                  <label className="status-label" htmlFor={`status-${item._id}`}>Status</label>
                  <select id={`status-${item._id}`} value={item.status} disabled={Boolean(busyId)} onChange={(event) => changeStatus(item, event.target.value)}>
                    <option value="active">Active</option><option value="lost">Lost</option><option value="recovered">Recovered</option>
                  </select>
                  {busyId === item._id && <p className="field-hint" aria-live="polite">Saving...</p>}
                  <div className="card-actions">
                    <Link className="quiet-button button-link" to={`/items/${item._id}/edit`}>Edit</Link>
                    <Link className="quiet-button button-link" to={`/items/${item._id}/label`}>QR label</Link>
                    <button className="quiet-button delete-button" type="button" disabled={Boolean(busyId)} onClick={() => setConfirmId(item._id)}>Delete</button>
                  </div>
                  {confirmId === item._id && <div className="delete-confirm"><p>Delete this item?</p><div className="card-actions"><button className="quiet-button delete-button" type="button" disabled={Boolean(busyId)} onClick={() => handleDelete(item._id)}>Yes, delete</button><button className="quiet-button" type="button" disabled={Boolean(busyId)} onClick={() => setConfirmId(null)}>Cancel</button></div></div>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
