import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createItem } from '../api/items.js';
import ItemForm from '../components/ItemForm.jsx';

export default function AddItem() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(body) {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await createItem(body);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel item-panel">
        <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
        <p className="eyebrow">YOUR ITEMS</p>
        <h1>Add an item</h1>
        <p className="form-intro">Add details to help identify your item.</p>
        <ItemForm onSubmit={handleSubmit} submitting={submitting} serverError={error} />
      </section>
    </main>
  );
}
