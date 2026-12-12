import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import WebsiteCard from '../components/WebsiteCard.jsx';
import { formatDateTime } from '../utils/format.js';

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [s, n] = await Promise.all([
        api.get('/api/monitor/stats'),
        api.get('/api/monitor/notifications', { params: { limit: 20 } }),
      ]);
      setStats(s.data.stats || []);
      setNotifications(n.data.notifications || []);
      setError('');
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000); // refresh every 30 s (server checks every 60 s)
    return () => clearInterval(id);
  }, [load]);

  async function handleDelete(site) {
    if (!window.confirm(`Delete ${site.name}?`)) return;
    await api.delete(`/api/websites/${site.id}`);
    load();
  }

  async function handleToggle(site) {
    await api.patch(`/api/websites/${site.id}`, { isActive: !site.isActive });
    load();
  }

  if (loading) return <div style={{ padding: 24 }}>Loading dashboard…</div>;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Your websites</h1>
        <Link to="/websites/add"><button type="button">Add website</button></Link>
      </div>
      {error && <div style={{ color: '#dc2626' }}>{error}</div>}

      {stats.length === 0 ? (
        <p>No websites yet. <Link to="/websites/add">Add your first website</Link> to start monitoring.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {stats.map((site) => (
            <WebsiteCard key={site.id} site={site} onDelete={handleDelete} onToggle={handleToggle} />
          ))}
        </div>
      )}

      <h2 style={{ marginTop: 32 }}>Notifications</h2>
      {notifications.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No outages or recoveries recorded yet. Notifications appear here only when a site’s status actually changes.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {notifications.map((n) => (
            <li key={n.id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
              <strong style={{ color: n.type === 'outage' ? '#dc2626' : '#16a34a' }}>
                {n.type === 'outage' ? 'OUTAGE' : 'RECOVERED'}
              </strong>{' '}
              {n.message} — {formatDateTime(n.type === 'outage' ? n.startedAt : n.resolvedAt)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}