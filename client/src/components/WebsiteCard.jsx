import React from 'react';
import { Link } from 'react-router-dom';
import { formatUptime, formatMs } from '../utils/format.js';

function statusColor(status) {
  if (status === 'up') return '#16a34a';
  if (status === 'down') return '#dc2626';
  return '#6b7280';
}

export default function WebsiteCard({ site, onDelete, onToggle }) {
  const declared = site.lastStatus || 'null';
  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, background: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to={`/websites/${site.id}`} style={{ fontWeight: 600, textDecoration: 'none', color: '#111' }}>
          {site.name}
        </Link>
        <span style={{
          color: statusColor(declared), border: `1px solid ${statusColor(declared)}`,
          borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 600,
        }}>
          {declared === 'null' ? 'pending' : declared.toUpperCase()}
        </span>
      </div>
      <div style={{ color: '#374151', fontSize: 14, marginTop: 6, wordBreak: 'break-all' }}>{site.url}</div>
      <div style={{ display: 'flex', gap: 24, marginTop: 12, fontSize: 14 }}>
        <span>Uptime (24h): <strong>{formatUptime(site.uptimePercentage24h)}</strong></span>
        <span>Avg response: <strong>{formatMs(site.avgResponseTime24h)}</strong></span>
        <span>Checks: <strong>{site.checks24h ?? 0}</strong></span>
      </div>
      {site.openIncident && (
        <div style={{ marginTop: 8, color: '#dc2626', fontSize: 13 }}>
          Down since {new Date(site.openIncident.startedAt).toLocaleString()}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={() => onToggle(site)}>
          {site.isActive ? 'Pause' : 'Resume'}
        </button>
        <button type="button" onClick={() => onDelete(site)}>Delete</button>
        <Link to={`/websites/${site.id}`}>Details</Link>
      </div>
    </div>
  );
}