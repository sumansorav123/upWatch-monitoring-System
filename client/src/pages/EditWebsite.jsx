import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api.js';

export default function EditWebsite() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/api/websites/${id}`);
        setName(res.data.website.name);
        setUrl(res.data.website.url);
      } catch (_err) {
        setError('Failed to load this website (it may belong to another user or not exist)');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.patch(`/api/websites/${id}`, { name: name.trim(), url: url.trim() });
      navigate(`/websites/${id}`);
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to save changes';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;

  return (
    <div style={{ maxWidth: 520, margin: '40px auto', padding: 24 }}>
      <h1>Edit website</h1>
      <p style={{ color: '#4b5563', fontSize: 14 }}>
        Changing the URL re-runs the same SSRF validation as adding a website: only public
        http(s) URLs on ports 80/443 are allowed. Monitoring history is kept.
      </p>
      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100}
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          URL
          <input value={url} onChange={(e) => setUrl(e.target.value)} required
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        {error && <div style={{ color: '#dc2626' }}>{error}</div>}
        <button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
      </form>
      <p><Link to={`/websites/${id}`}>← Back to details</Link></p>
    </div>
  );
}