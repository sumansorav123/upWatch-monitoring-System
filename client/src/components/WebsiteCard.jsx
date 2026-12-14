import React from 'react';
import { Link } from 'react-router-dom';
import { formatUptime, formatMs, formatRelativeTime } from '../utils/format.js';
import { Clock, Pause, Play, Trash2, ChevronRight } from 'lucide-react';

function StatusBadge({ status }) {
  if (status === 'up') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
        <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
        UP
      </span>
    );
  }
  if (status === 'down') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
        DOWN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      PENDING
    </span>
  );
}

export default function WebsiteCard({ site, onDelete, onToggle }) {
  const declared = site.lastStatus || 'null';
  const isPaused = !site.isActive;

  return (
    <div className="group rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link
            to={`/websites/${site.id}`}
            className="block truncate text-base font-semibold text-slate-900 hover:text-indigo-600"
          >
            {site.name}
          </Link>
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 block truncate text-sm text-indigo-600 hover:text-indigo-500"
          >
            {site.url}
          </a>
        </div>
        <StatusBadge status={declared} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg bg-slate-50 px-2 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Uptime 24h</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{formatUptime(site.uptimePercentage24h)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Avg response</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{formatMs(site.avgResponseTime24h)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Checks</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{site.checks24h ?? 0}</p>
        </div>
      </div>

      {site.openIncident && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-700">
          <span className="h-2 w-2 shrink-0 rounded-full bg-red-500 animate-pulse" />
          <span>Down since {new Date(site.openIncident.startedAt).toLocaleString()}</span>
        </div>
      )}

      {site.lastCheckedAt && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          Last checked {formatRelativeTime(site.lastCheckedAt)}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => onToggle(site)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-500"
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {isPaused ? 'Resume' : 'Pause'}
        </button>
        <button
          type="button"
          onClick={() => onDelete(site)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
        <Link
          to={`/websites/${site.id}`}
          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500"
        >
          Details
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}