import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Globe, Info } from 'lucide-react';

export default function EditWebsite() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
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
      showToast({ title: 'Website updated!', description: 'Changes saved successfully', variant: 'success' });
      navigate(`/websites/${id}`);
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to save changes';
      setError(msg);
      showToast({ title: 'Failed to save', description: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <span className="ml-3 text-slate-600">Loading...</span>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Edit website</h1>
        <p className="mt-2 text-sm text-slate-600">
          Update the name or URL. Changing the URL re-runs SSRF validation — only public http(s) URLs on ports 80/443 are allowed.
        </p>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="mb-6 flex gap-3 rounded-lg bg-cyan-50 border border-cyan-200 p-4">
          <Info className="h-5 w-5 shrink-0 text-cyan-600" aria-hidden="true" />
          <p className="text-sm text-cyan-800">
            Monitoring history is kept when you change the URL. The new URL will be validated with the same security checks used when adding a website.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Website name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="url" className="block text-sm font-medium text-slate-700 mb-1.5">
              URL
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Saving...
                </span>
              ) : (
                'Save changes'
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/websites/${id}`)}
              className="inline-flex justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      <p className="mt-6 text-center text-sm">
        <Link to={`/websites/${id}`} className="font-medium text-indigo-600 hover:text-indigo-500">
          ← Back to details
        </Link>
      </p>
    </div>
  );
}