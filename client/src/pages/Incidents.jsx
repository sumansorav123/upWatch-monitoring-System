import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { formatDateTime } from '../utils/format.js';

/**
 * Incident history — derived from the notifications endpoint (which is
 * itself derived from Incidents). Outage rows pair with their recovery.
 */
export default function Incidents() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/api/monitor/notifications', { params: { limit: 100 } });
        setItems(res.data.notifications || []);
      } catch (_err) {
        setError('Failed to load incidents');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div style={{ padding: 24 }}>Loading incidents…</div>;

  // Group: outage event starts an incident; its recovery sibling ends it.
  const rows = [];
  const seen = new Set();
  for (const n of items) {
    if (n.type !== 'outage') continue;
    const baseId = n.id;
    const recovery = items.find((x) => x.id === `${baseId}-recovery`);
    rows.push({
      id: baseId,
      websiteId: n.websiteId,
      websiteName: n.websiteName,
      websiteUrl: n.websiteUrl,
      startedAt: n.startedAt,
      resolvedAt: recovery ? recovery.resolvedAt : n.resolvedAt,
      status: recovery ? 'resolved' : n.status,
    });
    seen.add(baseId);
  }
  // Recoveries without a matching outage in this window (edge) — show as own rows
  for (const n of items) {
    if (n.type === 'recovery' && !seen.has(n.id.replace(/-recovery$/, ''))) {
      rows.push({
        id: n.id,
        websiteId: n.websiteId,
        websiteName: n.websiteName,
        websiteUrl: n.websiteUrl,
        startedAt: n.startedAt,
        resolvedAt: n.resolvedAt,
        status: 'resolved',
      });
    }
  }
  rows.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));

  function duration(r) {
    if (!r.resolvedAt) return 'ongoing';
    const mins = Math.round((new Date(r.resolvedAt) - new Date(r.startedAt)) / 60000);
    if (mins < 60) return `${mins} min`;
    return `${Math.round(mins / 60)} h ${mins % 60} min`;
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <h1>Incident history</h1>
      <p style={{ color: '#4b5563', fontSize: 14 }}>
        One incident per real outage — opened only after two consecutive failed checks,
        resolved on the first success afterwards.
      </p>
      {error && <div style={{ color: '#dc2626' }}>{error}</div>}
      {rows.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No incidents recorded yet.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Website</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Started</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Resolved</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Duration</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>
                  <Link to={`/websites/${r.websiteId}`}>{r.websiteName}</Link>
                  <div style={{ color: '#6b7280', fontSize: 12 }}>{r.websiteUrl}</div>
                </td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{formatDateTime(r.startedAt)}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{r.resolvedAt ? formatDateTime(r.resolvedAt) : '—'}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>{duration(r)}</td>
                <td style={{ padding: 6, borderBottom: '1px solid #f3f4f6', color: r.status === 'open' ? '#dc2626' : '#16a34a' }}>
                  {r.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}