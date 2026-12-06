import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../api/client.js';

const types = ['bag', 'laptop', 'phone', 'wallet', 'keys', 'bike', 'other'];
const photoTypes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export default function ItemForm({ item, onSubmit, submitting, serverError }) {
  const [name, setName] = useState(item?.name || '');
  const [type, setType] = useState(item?.type || '');
  const [description, setDescription] = useState(item?.description || '');
  const [rewardNote, setRewardNote] = useState(item?.rewardNote || '');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function handlePhotoChange(event) {
    const file = event.target.files[0] || null;
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : '');
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!name.trim() || name.trim().length > 100) return setError('Enter a name of up to 100 characters.');
    if (!types.includes(type)) return setError('Choose a valid item type.');
    if (description.trim().length > 2000 || rewardNote.trim().length > 500) return setError('Description or reward note is too long.');
    if (photo) {
      const extension = photo.name.split('.').pop().toLowerCase();
      if (!photo.name.includes('.') || photoTypes[extension] !== photo.type) return setError('Choose a JPEG, PNG, or WebP image.');
      if (photo.size > 2 * 1024 * 1024) return setError('Photo must be 2 MB or smaller.');
    }
    const body = new FormData();
    body.append('name', name.trim());
    body.append('type', type);
    body.append('description', description.trim());
    body.append('rewardNote', rewardNote.trim());
    if (photo) body.append('photo', photo);
    return onSubmit(body);
  }

  const imageUrl = preview || (item?.photoUrl ? `${API_BASE_URL}${item.photoUrl}` : '');
  return (
    <form className="auth-form item-form" onSubmit={handleSubmit} noValidate>
      <p className="field-hint">Finders who scan your QR can see the name, type, status, photo, and reward note. The description stays private.</p>
      <label htmlFor="item-name">Name</label>
      <input id="item-name" type="text" autoComplete="off" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} required />
      <label htmlFor="item-type">Type</label>
      <select id="item-type" value={type} onChange={(event) => setType(event.target.value)} required>
        <option value="">Choose a type</option>
        {types.map((value) => <option key={value} value={value}>{value}</option>)}
      </select>
      <label htmlFor="item-description">Description</label>
      <textarea id="item-description" maxLength={2000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} />
      <label htmlFor="item-reward">Reward note</label>
      <textarea id="item-reward" maxLength={500} rows={3} value={rewardNote} onChange={(event) => setRewardNote(event.target.value)} />
      <label htmlFor="item-photo">{item?.photoUrl ? 'Replace photo (optional)' : 'Photo (optional)'}</label>
      <input id="item-photo" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
      <p className="field-hint">JPEG, PNG or WebP, up to 2 MB.</p>
      {imageUrl && <img className="photo-preview" src={imageUrl} alt={preview ? 'Selected photo preview' : 'Current item photo'} />}
      {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}
      <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save item'}</button>
      <Link className="back-link" to="/">Cancel</Link>
    </form>
  );
}
