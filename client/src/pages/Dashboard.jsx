import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import WebsiteCard from '../components/WebsiteCard.jsx';
import { formatDateTime, formatUptime, formatMs } from '../utils/format.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { PlusCircle, Globe, AlertTriangle, CheckCircle, Activity, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';

/** Slice label rendered inside the donut: dark text, bold, never clipped by slice color. */
function renderPieLabel({ cx, cy, midAngle, innerRadius, outerRadius, name, percent }) {
  if (!percent || percent < 0.04) return null; // too small to label without overlap
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="#ffffff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={700}
      style={{ textShadow: '0 1px 2px rgba(15,23,42,0.45)' }}
    >
      {`${name} ${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

/** Shared card shell: equal height within a grid row, consistent padding/type/border. */
function StatCard({ icon: Icon, iconClasses, label, value, valueClasses = 'text-slate-900' }) {
  return (
    <div className="flex h-full items-center gap-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className={`shrink-0 rounded-lg p-2.5 ${iconClasses}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className={`mt-0.5 truncate text-2xl font-semibold leading-tight ${valueClasses}`}>{value}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notificationsError, setNotificationsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    try {
      const [s, n] = await Promise.all([
        api.get('/api/monitor/stats'),
        api.get('/api/monitor/notifications', { params: { limit: 20 } }),
      ]);
      setStats(s.data.stats || []);
      setNotifications(n.data.notifications || []);
      setError('');
      setNotificationsError('');
    } catch (err) {
      setError('Failed to load dashboard data');
      setNotificationsError('Failed to load notifications');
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
    setDeleteTarget(site);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/websites/${deleteTarget.id}`);
      showToast({ title: 'Website deleted', description: deleteTarget.name, variant: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Delete failed', description: 'Could not delete this website', variant: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  }

  async function handleToggle(site) {
    try {
      await api.patch(`/api/websites/${site.id}`, { isActive: !site.isActive });
      showToast({
        title: site.isActive ? 'Monitoring paused' : 'Monitoring resumed',
        description: site.name,
        variant: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Action failed', description: 'Could not update monitoring status', variant: 'error' });
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const totalSites = stats.length;
  const upSites = stats.filter((s) => s.lastStatus === 'up').length;
  const downSites = stats.filter((s) => s.lastStatus === 'down').length;
  const pendingSites = totalSites - upSites - downSites;

  const avgUptime = totalSites > 0
    ? stats.reduce((sum, s) => sum + (s.uptimePercentage24h || 0), 0) / totalSites
    : null;
  const avgResponse = totalSites > 0
    ? Math.round(stats.reduce((sum, s) => sum + (s.avgResponseTime24h || 0), 0) / totalSites)
    : null;

  // Pie chart data for uptime distribution
  const pieData = [
    { name: 'UP', value: upSites, color: '#10b981' },
    { name: 'DOWN', value: downSites, color: '#ef4444' },
    { name: 'PENDING', value: pendingSites, color: '#94a3b8' },
  ].filter((d) => d.value > 0);

  // Response time chart data - avg per site
  const responseChartData = stats.slice(0, 8).map((s) => ({
    name: s.name.length > 12 ? s.name.slice(0, 12) + '…' : s.name,
    avg: s.avgResponseTime24h || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Your websites</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitoring {totalSites} site{totalSites !== 1 ? 's' : ''} • Checks every 60 seconds
          </p>
        </div>
        <Link
          to="/websites/add"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <PlusCircle className="h-5 w-5" aria-hidden="true" />
          Quick Add Website
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {/* Stat cards — equal height per row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatCard icon={Globe} iconClasses="bg-indigo-100 text-indigo-600" label="Total Monitored" value={totalSites} />
        <StatCard icon={CheckCircle} iconClasses="bg-emerald-100 text-emerald-600" label="Currently UP" value={upSites} valueClasses="text-emerald-600" />
        <StatCard icon={AlertTriangle} iconClasses="bg-red-100 text-red-600" label="Currently DOWN" value={downSites} valueClasses="text-red-600" />
        <StatCard icon={Activity} iconClasses="bg-cyan-100 text-cyan-700" label="Avg Uptime" value={formatUptime(avgUptime)} />
        <div className="col-span-2 md:col-span-1 [&>*]:h-full">
          <StatCard icon={Clock} iconClasses="bg-amber-100 text-amber-700" label="Avg Response" value={formatMs(avgResponse)} />
        </div>
      </div>

      {/* Charts row */}
      {totalSites > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="mb-1 text-base font-semibold text-slate-900">Status distribution</h3>
            <p className="mb-2 text-xs text-slate-500">Share of monitored websites by current status</p>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={renderPieLabel}
                    labelLine={false}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      color: '#0f172a',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.12)',
                    }}
                    labelStyle={{ color: '#0f172a', fontWeight: 600 }}
                    itemStyle={{ color: '#334155' }}
                    formatter={(value, name) => [`${value} website${value !== 1 ? 's' : ''}`, name]}
                  />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    iconSize={10}
                    wrapperStyle={{ fontSize: 13, color: '#334155', paddingTop: 8 }}
                    formatter={(value) => <span style={{ color: '#1e293b', fontWeight: 500 }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="mb-1 text-base font-semibold text-slate-900">Response time by website (ms)</h3>
            <p className="mb-2 text-xs text-slate-500">Average successful-check response time, last 24 hours</p>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={responseChartData} margin={{ top: 5, right: 10, left: -5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} stroke="#94a3b8" interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} stroke="#94a3b8" width={44} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      color: '#0f172a',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.12)',
                    }}
                    labelStyle={{ color: '#0f172a', fontWeight: 600 }}
                    itemStyle={{ color: '#334155' }}
                    formatter={(value) => [`${value} ms`, 'Avg response']}
                    labelFormatter={(label) => `Website: ${label}`}
                  />
                  <Line type="monotone" dataKey="avg" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Websites grid */}
      {stats.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200">
          <Globe className="mx-auto h-12 w-12 text-slate-300" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-medium text-slate-900">No websites yet</h3>
          <p className="mt-2 text-sm text-slate-500">
            Add your first website to start monitoring uptime every 60 seconds.
          </p>
          <Link
            to="/websites/add"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            <PlusCircle className="h-5 w-5" />
            Add your first website
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {stats.map((site) => (
            <WebsiteCard key={site.id} site={site} onDelete={handleDelete} onToggle={handleToggle} />
          ))}
        </div>
      )}

      {/* Notifications section */}
      <section aria-labelledby="recent-notifications">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-notifications" className="text-xl font-semibold tracking-tight text-slate-900">Recent notifications</h2>
          <Link to="/incidents" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
            View all incidents →
          </Link>
        </div>

        {notificationsError ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200" role="alert">
            <AlertTriangle className="mx-auto h-10 w-10 text-red-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-900">Couldn't load recent notifications</p>
            <p className="mt-1 text-sm text-slate-500">Your websites and stats above are unaffected. Please refresh the page to retry.</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
            <CheckCircle className="mx-auto h-10 w-10 text-green-500" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">
              No outages or recoveries recorded yet. Notifications appear here only when a site's status actually changes.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200 divide-y divide-slate-100">
            {notifications.slice(0, 10).map((n) => (
              <div key={n.id} className="flex items-start gap-3 px-5 py-4 hover:bg-slate-50">
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    n.type === 'outage' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                  }`}
                >
                  {n.type === 'outage' ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-900">
                    <span className={`font-semibold ${n.type === 'outage' ? 'text-red-600' : 'text-green-600'}`}>
                      {n.type === 'outage' ? 'OUTAGE' : 'RECOVERED'}
                    </span>{' '}
                    {n.message}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDateTime(n.type === 'outage' ? n.startedAt : n.resolvedAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete website"
        description={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This will permanently remove its monitoring history and cannot be undone.` : ''}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}