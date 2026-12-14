import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { User, Lock, Mail, Eye, EyeOff } from 'lucide-react';

export default function Profile() {
  const { user, refresh } = useAuth();
  const { showToast } = useToast();
  const [username, setUsername] = useState(user ? user.username : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const body = {};
      if (username.trim() && username.trim() !== (user && user.username)) body.username = username.trim();
      if (password) body.password = password;
      if (Object.keys(body).length === 0) {
        setError('Enter a new username and/or password to save.');
        showToast({ title: 'No changes', description: 'Nothing to update', variant: 'error' });
        return;
      }
      await api.patch('/api/auth/me', body);
      setPassword('');
      await refresh();
      showToast({ title: 'Profile updated!', description: 'Your changes have been saved', variant: 'success' });
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to update profile';
      setError(msg);
      showToast({ title: 'Update failed', description: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <span className="ml-3 text-slate-600">Loading profile...</span>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Profile settings</h1>
        <p className="mt-2 text-sm text-slate-600">
          Manage your account information. Email cannot be changed in the MVP.
        </p>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 mb-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-900">{user.username}</p>
            <p className="flex items-center gap-1 text-sm text-slate-500">
              <Mail className="h-4 w-4" />
              {user.email}
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={50}
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">
              New password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                placeholder="Leave blank to keep current password"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Minimum 6 characters. Leave blank if you don't want to change it.</p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
          </div>
        </form>
      </div>

      <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        <p><strong>Security tip:</strong> Use a strong, unique password for your UpWatch account. Your session is secured with an HttpOnly cookie — never share your credentials.</p>
      </div>
    </div>
  );
}