import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { formatMs, formatDateTime, formatUptime } from '../utils/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { ArrowLeft, Edit, Trash2, Play, Pause, CheckCircle, XCircle, Clock } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

export default function WebsiteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [website, setWebsite] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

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
    try {
      await api.delete(`/api/websites/${id}`);
      showToast({ title: 'Website deleted', description: 'Monitoring stopped and history removed', variant: 'success' });
      navigate('/');
    } catch (err) {
      showToast({ title: 'Delete failed', description: 'Could not delete this website', variant: 'error' });
    } finally {
      setShowDeleteDialog(false);
    }
  }

  async function handleToggle() {
    try {
      await api.patch(`/api/websites/${id}`, { isActive: !website.isActive });
      showToast({
        title: website.isActive ? 'Monitoring paused' : 'Monitoring resumed',
        description: website.isActive ? 'Checks paused for this site' : 'Checks resumed for this site',
        variant: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Action failed', description: 'Could not update monitoring status', variant: 'error' });
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <span className="ml-3 text-slate-600">Loading details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-center">
          <p className="text-red-700">{error}</p>
          <Link to="/" className="mt-3 inline-block font-medium text-indigo-600 hover:text-indigo-500">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!website) return null;

  const upPoints = history.filter((p) => p.status === 'up');
  const uptimePct = history.length ? ((upPoints.length / history.length) * 100).toFixed(2) : null;
  const avgResponse = upPoints.length
    ? Math.round(upPoints.reduce((a, p) => a + (p.responseTime || 0), 0) / upPoints.length)
    : null;

  const currentStatus = website.lastStatus;
  const isUp = currentStatus === 'up';
  const isDown = currentStatus === 'down';
  const isPending = currentStatus === 'null' || !currentStatus;

  // Chart data - last 50 points
  const chartData = history.slice(-50).map((p, idx) => ({
    idx,
    time: new Date(p.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: p.status === 'up' ? 100 : 0,
    responseTime: p.responseTime || 0,
    httpCode: p.httpStatusCode || '—',
  }));

  return (
    <div className="w-full">
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500 mb-6">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Header card */}
      <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            {/* Large status indicator */}
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${
                isUp ? 'bg-green-100 text-green-700' : isDown ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isUp ? (
                <CheckCircle className="h-9 w-9" aria-hidden="true" />
              ) : isDown ? (
                <XCircle className="h-9 w-9" aria-hidden="true" />
              ) : (
                <Clock className="h-9 w-9" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{website.name}</h1>
              <a href={website.url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-sm text-indigo-600 hover:text-indigo-500">
                {website.url}
              </a>
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    isUp ? 'bg-green-100 text-green-800' : isDown ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isPending ? 'PENDING' : currentStatus.toUpperCase()}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    website.isActive ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {website.isActive ? 'Active' : 'Paused'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/websites/${id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              <Edit className="h-4 w-4" />
              Edit
            </Link>
            <button
              type="button"
              onClick={handleToggle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              {website.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {website.isActive ? 'Pause' : 'Resume'}
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteDialog(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-500"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Uptime (24h)</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{uptimePct ? `${uptimePct}%` : '—'}</p>
          <p className="mt-1 text-xs text-slate-500">{history.length} checks</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Avg response</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{formatMs(avgResponse)}</p>
          <p className="mt-1 text-xs text-slate-500">Successful checks</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Latest HTTP</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {history.length > 0 ? (history[history.length - 1].httpStatusCode ?? '—') : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Most recent check</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Last checked</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {history.length > 0 ? formatDateTime(history[history.length - 1].checkedAt) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Every 60 seconds</p>
        </div>
      </div>

      {/* Charts */}
      {chartData.length > 0 && (
        <div className="grid gap-6 mb-6 lg:grid-cols-2">
          <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Uptime history</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: 8, color: '#f1f5f9' }}
                    labelStyle={{ color: '#e2e8f0' }}
                    formatter={(value, name) => [value === 100 ? 'UP' : 'DOWN', 'Status']}
                    labelFormatter={(label) => `Time: ${label}`}
                  />
                  <Area type="monotone" dataKey="status" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Response time (ms)</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: 8, color: '#f1f5f9' }}
                    labelStyle={{ color: '#e2e8f0' }}
                    formatter={(value) => [`${value} ms`, 'Response time']}
                    labelFormatter={(label) => `Time: ${label}`}
                  />
                  <Line type="monotone" dataKey="responseTime" stroke="#6366f1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent checks table */}
      <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200 overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Recent checks</h2>
          <p className="text-sm text-slate-500">Last 24 hours • {history.length} checks recorded</p>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <Clock className="mx-auto h-12 w-12 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm">No checks yet — the monitor runs every 60 seconds.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Checked at</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">HTTP</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Response time</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {history.slice().reverse().slice(0, 50).map((p, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-slate-900">{formatDateTime(p.checkedAt)}</td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${p.status === 'up' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {p.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-slate-900">{p.httpStatusCode ?? '—'}</td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-slate-900">{formatMs(p.responseTime)}</td>
                    <td className="px-6 py-3 text-sm text-red-600">{p.error || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete website"
        description={`Are you sure you want to delete ${website.name}? This will permanently remove its monitoring history and cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </div>
  );
}