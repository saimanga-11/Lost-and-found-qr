import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getItem, getItemQr } from '../api/items.js';

function qrFilename(name) {
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return `qr-${slug || 'item'}.png`;
}

export default function ItemLabel() {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getItem(id), getItemQr(id)]).then(([itemResult, qrResult]) => {
      if (active) setResult({ id, item: itemResult.item, qr: qrResult.qr, url: qrResult.url });
    }).catch((error) => {
      if (active) setResult({ id, error: error.status === 404 ? 'This item could not be found or is not available to your account.' : error.message });
    });
    return () => { active = false; };
  }, [id]);

  if (!result || result.id !== id) {
    return <main className="screen-state" aria-live="polite">Loading label...</main>;
  }

  if (result.error) {
    return <main className="auth-page"><section className="auth-panel"><p className="form-error" role="alert">{result.error}</p><Link className="back-link label-error-back" to="/">Back to dashboard</Link></section></main>;
  }

  return (
    <main className="label-page">
      <div className="label-heading">
        <Link className="wordmark" to="/">Lost &amp; Found <span>QR</span></Link>
        <h1>QR label</h1>
        <p className="form-intro">Print a label or download the QR code for your item.</p>
      </div>
      <article className="label-card">
        <img className="label-qr" src={result.qr} alt={`QR code for ${result.item.name}`} />
        <h2>{result.item.name}</h2>
        <p>Found this? Scan to contact the owner</p>
        <p className="label-url">{result.url}</p>
      </article>
      <div className="label-actions">
        <button className="primary-button" type="button" onClick={() => window.print()}>Print label</button>
        <a className="quiet-button button-link" href={result.qr} download={qrFilename(result.item.name)}>Download QR</a>
        <Link className="quiet-button button-link" to="/">Back to dashboard</Link>
      </div>
    </main>
  );
}
