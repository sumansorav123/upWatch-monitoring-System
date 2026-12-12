import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { formatMs, formatDateTime } from '../utils/format.js';

export default function WebsiteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [website, setWebsite] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [w, h] = await Promise.all([
        api.get(`/api/websites/${id}`),
        api.get(`/api/monitor/history/${id}`),
      ]);
      setWebsite(w.data.website);
      setHistory(h.data.points || []);
      setError('');
    } catch (err) {
      setError('Failed to load website (it may belong to another user or not exist)');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    if (!window.confirm('Delete this website and its history?')) return;
    await api.delete(`/api/websites/${id}`);
    navigate('/');
  }

  async function handleToggle() {
    await api.patch(`/api/websites/${id}`, { isActive: !website.isActive });
    load();
  }

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (error) return <div style={{ padding: 24, color: '#dc2626' }}>{error} <Link to="/">← Dashboard</Link></div>;
  if (!website) return null;

  const up = history.filter((p) => p.status === 'up');
  const uptime = history.length ? ((up.length / history.length) * 100).toFixed(2) : null;
  const avg = up.length
    ? Math.round(up.reduce((a, p) => a + (p.responseTime || 0), 0) / up.length)
    : null;

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: 24 }}>
      <Link to="/">← Dashboard</Link>
      <h1>{website.name}</h1>
      <div style={{ color: '#374151', wordBreak: 'break-all' }}>{website.url}</div>
      <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
        <span>Declared status: <strong>{website.lastStatus}</strong></span>
        <span>Active: <strong>{website.isActive ? 'Yes' : 'Paused'}</strong></span>
        <span>Uptime (shown window): <strong>{uptime ? `${uptime}%` : '—'}</strong></span>
        <span>Avg response: <strong>{formatMs(avg)}</strong></span>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Link to={`/websites/${website.id}/edit`}><button type="button">Edit</button></Link>
        <button type="button" onClick={handleToggle}>{website.isActive ? 'Pause monitoring' : 'Resume monitoring'}</button>
        <button type="button" onClick={handleDelete}>Delete website</button>
      </div>

      <h2 style={{ marginTop: 32 }}>Recent checks (last 24 h)</h2>
      {history.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No checks yet — the monitor runs every 60 seconds.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Checked at</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Status</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>HTTP</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Response time</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Error</th>
            </tr>
          </thead>
          <tbody>
            {history.slice().reverse().map((p, i) => (
              <tr key={i}>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{formatDateTime(p.checkedAt)}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6', color: p.status === 'up' ? '#16a34a' : '#dc2626' }}>{p.status}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{p.httpStatusCode ?? '—'}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{formatMs(p.responseTime)}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{p.error || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}