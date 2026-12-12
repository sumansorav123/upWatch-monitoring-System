import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Badge showing count of currently open (unresolved) outages.
 * Polls /api/monitor/notifications on an interval.
 */
export default function NotificationBadge() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setCount(0);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const res = await api.get('/api/monitor/notifications', { params: { limit: 50 } });
        if (cancelled) return;
        const open = (res.data.notifications || []).filter((n) => n.type === 'outage' && n.status === 'open').length;
        setCount(open);
      } catch (_err) {
        if (!cancelled) setCount(0);
      }
    }
    load();
    const id = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user]);

  if (!user || count === 0) return null;
  return (
    <span
      title={`${count} active outage(s)`}
      style={{
        background: '#dc2626', color: '#fff', borderRadius: 999,
        padding: '1px 8px', fontSize: 12, marginRight: 8,
      }}
    >
      {count} down
    </span>
  );
}