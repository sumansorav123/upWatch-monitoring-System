import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBadge from './NotificationBadge.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <nav style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '12px 24px', borderBottom: '1px solid #ddd' }}>
      <Link to="/" style={{ fontWeight: 700, textDecoration: 'none', color: '#111' }}>UpWatch</Link>
      {user ? (
        <>
          <Link to="/">Dashboard</Link>
          <Link to="/websites/add">Add website</Link>
          <Link to="/incidents">Incidents</Link>
          <span style={{ marginLeft: 'auto' }}>
            <NotificationBadge />{' '}
            <Link to="/profile">{user.username} ({user.email})</Link>
          </span>
          <button type="button" onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </span>
      )}
    </nav>
  );
}