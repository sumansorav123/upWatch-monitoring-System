import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api.js';

export default function Profile() {
  const { user, refresh } = useAuth();
  const [username, setUsername] = useState(user ? user.username : '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const body = {};
      if (username.trim() && username.trim() !== (user && user.username)) body.username = username.trim();
      if (password) body.password = password;
      if (Object.keys(body).length === 0) {
        setError('Enter a new username and/or password to save.');
        return;
      }
      await api.patch('/api/auth/me', body);
      setPassword('');
      await refresh();
      setSuccess('Profile updated.');
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error) || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return <div style={{ padding: 24 }}>Loading…</div>;

  return (
    <div style={{ maxWidth: 520, margin: '40px auto', padding: 24 }}>
      <h1>Profile</h1>
      <p style={{ color: '#4b5563', fontSize: 14 }}>
        Signed in as <strong>{user.email}</strong>. Email can't be changed here (MVP);
        update your username or password below.
      </p>
      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={50}
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          New password (leave blank to keep the current one)
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6}
            style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        {error && <div style={{ color: '#dc2626' }}>{error}</div>}
        {success && <div style={{ color: '#16a34a' }}>{success}</div>}
        <button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
      </form>
    </div>
  );
}