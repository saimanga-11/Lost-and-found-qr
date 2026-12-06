import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getItem, updateItem } from '../api/items.js';
import ItemForm from '../components/ItemForm.jsx';

export default function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    getItem(id).then((result) => {
      if (active) { setItem(result.item); setLoadError(''); }
    }).catch((requestError) => {
      if (active) {
        setItem(null);
        setLoadError(requestError.status === 404 || requestError.status === 403
          ? 'This item could not be found or is not available to your account.'
          : requestError.status === 401
            ? 'Your session has expired. Please sign in again.'
            : requestError.message);
      }
    }).finally(() => {
      if (active) setLoadedId(id);
    });
    return () => { active = false; };
  }, [id]);

  async function handleSubmit(body) {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await updateItem(id, body);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const loading = loadedId !== id;
  return (
    <main className="auth-page">
      <section className="auth-panel item-panel">
        <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
        <p className="eyebrow">YOUR ITEMS</p>
        <h1>Edit item</h1>
        {loading && <p className="form-intro" aria-live="polite">Loading item...</p>}
        {!loading && loadError && <p className="form-error" role="alert">{loadError}</p>}
        {!loading && loadError && <Link className="back-link" to="/">Back to dashboard</Link>}
        {!loading && !loadError && item && <ItemForm key={item._id} item={item} onSubmit={handleSubmit} submitting={submitting} serverError={error} />}
      </section>
    </main>
  );
}
