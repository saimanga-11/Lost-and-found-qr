import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { API_BASE_URL } from '../api/client.js';
import { getPublicTag, submitReport } from '../api/public.js';

function ScanContent({ tagId }) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    getPublicTag(tagId).then((result) => {
      if (active.current) setItem(result);
    }).catch((requestError) => {
      if (active.current) setLoadError(requestError.status === 404
        ? "This tag isn't valid or is no longer active."
        : requestError.message);
    }).finally(() => {
      if (active.current) setLoading(false);
    });
    return () => { active.current = false; };
  }, [tagId]);

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    const existing = Boolean(meta);
    const previous = meta?.getAttribute('content');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex');
    return () => {
      if (!existing) meta.remove();
      else if (previous === null) meta.removeAttribute('content');
      else meta.setAttribute('content', previous);
    };
  }, []);

  function shareLocation() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location is not available on this device. You can still send your message.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((position) => {
      if (!active.current) return;
      setLocation({ lat: Number(position.coords.latitude.toFixed(3)), lng: Number(position.coords.longitude.toFixed(3)) });
      setLocating(false);
    }, () => {
      if (!active.current) return;
      setLocationError('Unable to get your location. You can still send your message.');
      setLocating(false);
    }, { enableHighAccuracy: false, timeout: 10000 });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setError('');
    if (!message.trim()) {
      setError('Please enter a message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitReport(tagId, { message, finderContact: contact, website, ...(location ? { location } : {}) });
      if (active.current) setSent(true);
    } catch (requestError) {
      if (!active.current) return;
      if (requestError.status === 409) setRecovered(true);
      else setError(requestError.status === 429 ? 'Too many messages from this device. Please try again later.' : requestError.message);
    } finally {
      if (active.current) setSubmitting(false);
    }
  }

  return (
    <main className="scan-page">
      <section className="scan-panel">
        <div className="wordmark">Lost &amp; Found <span>QR</span></div>
        {loading && <p className="form-intro" aria-live="polite">Loading item...</p>}
        {!loading && loadError && <p className="form-error scan-notice" role="alert">{loadError}</p>}
        {!loading && !loadError && item && <>
          <p className="eyebrow">FOUND AN ITEM?</p>
          {item.photoUrl && <img className="scan-photo" src={`${API_BASE_URL}${item.photoUrl}`} alt={`Photo of ${item.name}`} />}
          <div className="scan-item-heading"><h1>{item.name}</h1><span className={`status-badge status-${recovered ? 'recovered' : item.status}`}>{recovered ? 'recovered' : item.status}</span></div>
          <p className="scan-type">{item.type}</p>
          {item.rewardNote && <p className="scan-reward"><strong>Reward note:</strong> {item.rewardNote}</p>}
          <p className="scan-privacy">Your message goes to the owner. You won't see the owner's personal details.</p>
          {(recovered || item.status === 'recovered') ? <p className="scan-notice" role="status">This item has been recovered.</p>
            : sent ? <p className="scan-notice" role="status">Thank you! The owner has been notified.</p>
              : <form className="auth-form scan-form" onSubmit={handleSubmit} noValidate>
                <label htmlFor="finder-message">Message</label>
                <textarea id="finder-message" rows={5} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} required aria-describedby="message-count" />
                <p id="message-count" className="field-hint">{message.length} / 1000 characters</p>
                <label htmlFor="finder-contact">Contact (optional)</label>
                <input id="finder-contact" type="text" autoComplete="off" maxLength={100} value={contact} onChange={(event) => setContact(event.target.value)} aria-describedby="contact-hint" />
                <p id="contact-hint" className="field-hint">Optional. The owner will see this. Only share what you're comfortable with.</p>
                <p className="field-hint location-hint">You can optionally share an approximate location with the owner.</p>
                {location ? <div className="location-state"><p>Approximate location added.</p><button className="quiet-button" type="button" onClick={() => setLocation(null)}>Remove location</button></div>
                  : <button className="quiet-button location-button" type="button" disabled={locating} onClick={shareLocation}>{locating ? 'Getting location...' : 'Share my approximate location'}</button>}
                {locationError && <p className="form-error" role="status">{locationError}</p>}
                <div className="honeypot" aria-hidden="true"><label htmlFor="finder-website">Website</label><input id="finder-website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Sending...' : 'Send message'}</button>
              </form>}
        </>}
      </section>
    </main>
  );
}

export default function Scan() {
  const { tagId } = useParams();
  return <ScanContent key={tagId} tagId={tagId} />;
}
