import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { formatDateTime } from '../utils/format.js';
import { AlertTriangle, CheckCircle, Clock, RefreshCw } from 'lucide-react';

/**
 * Incident history — derived from the notifications endpoint (which is
 * itself derived from Incidents). Outage rows pair with their recovery.
 */
export default function Incidents() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/monitor/notifications', { params: { limit: 100 } });
      setItems(res.data.notifications || []);
      setError('');
    } catch (err) {
      const msg =
        (err.response && err.response.data && err.response.data.error) ||
        'Failed to load incidents. Check your connection and try again.';
      setError(msg);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <span className="ml-3 text-slate-600">Loading incidents...</span>
      </div>
    );
  }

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
    if (!r.resolvedAt) return 'Ongoing';
    const mins = Math.round((new Date(r.resolvedAt) - new Date(r.startedAt)) / 60000);
    if (mins < 60) return `${mins} min`;
    return `${Math.round(mins / 60)} h ${mins % 60} min`;
  }

  return (
    <div className="w-full">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Incident history</h1>
          <p className="mt-2 text-sm text-slate-600">
            One incident per real outage — opened only after two consecutive failed checks, resolved on the first success afterwards.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200" role="alert">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-500" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-medium text-slate-900">Couldn't load incident history</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200">
          <CheckCircle className="mx-auto h-12 w-12 text-green-500" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-medium text-slate-900">No incidents recorded</h3>
          <p className="mt-2 text-sm text-slate-500">
            All your monitored websites are healthy. Incidents will appear here when a site goes down.
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Website</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Started</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Resolved</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Duration</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <Link to={`/websites/${r.websiteId}`} className="font-medium text-indigo-600 hover:text-indigo-500">
                        {r.websiteName}
                      </Link>
                      <div className="mt-0.5 truncate text-xs text-slate-500">{r.websiteUrl}</div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-900">{formatDateTime(r.startedAt)}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-900">{r.resolvedAt ? formatDateTime(r.resolvedAt) : '—'}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-900">
                      <span className={`inline-flex items-center gap-1 ${!r.resolvedAt ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                        {!r.resolvedAt && <Clock className="h-3.5 w-3.5" />}
                        {duration(r)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          r.status === 'open'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {r.status === 'open' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle className="h-3 w-3" />
                        )}
                        {r.status === 'open' ? 'Open' : 'Resolved'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}