import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api.js';

export default function AddWebsite() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/websites', { name: name.trim(), url: url.trim() });
      navigate('/');
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to add website';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: '40px auto', padding: 24 }}>
      <h1>Add a website to monitor</h1>
      <p style={{ color: '#4b5563', fontSize: 14 }}>
        UpWatch checks this URL every 60 seconds. A site is declared down only after two
        consecutive failed checks. Only public http(s) URLs on ports 80/443 are allowed —
        private addresses, localhost and cloud metadata endpoints are blocked.
      </p>
      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100}
            placeholder="My site" style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          URL
          <input value={url} onChange={(e) => setUrl(e.target.value)} required
            placeholder="https://example.com" style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        {error && <div style={{ color: '#dc2626' }}>{error}</div>}
        <button type="submit" disabled={submitting}>{submitting ? 'Adding…' : 'Add website'}</button>
      </form>
      <p><Link to="/">← Back to dashboard</Link></p>
    </div>
  );
}