import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Layout from './layout/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AddWebsite from './pages/AddWebsite.jsx';
import EditWebsite from './pages/EditWebsite.jsx';
import WebsiteDetail from './pages/WebsiteDetail.jsx';
import Profile from './pages/Profile.jsx';
import Incidents from './pages/Incidents.jsx';

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      </div>
    );
  }
  if (user) return <Navigate to="/" replace />;
  return children;
}

function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="/" className="text-lg font-bold tracking-tight text-slate-900">
            UpWatch
          </a>
          <nav className="flex items-center gap-4 text-sm">
            <a href="/login" className="font-medium text-slate-600 hover:text-slate-900">
              Login
            </a>
            <a href="/register" className="font-medium text-slate-600 hover:text-slate-900">
              Register
            </a>
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      </div>
    );
  }

  // Single flat Routes tree. (Previously AuthLayout/ProtectedRoutes each
  // rendered their own nested <Routes>, which in React Router v6 match
  // against the path remaining after the parent match — so inner
  // "/login" never matched under parent "/login", leaving a blank page.)
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <AuthLayout>
              <Login />
            </AuthLayout>
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <AuthLayout>
              <Register />
            </AuthLayout>
          </PublicRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/websites/add" element={<AddWebsite />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/incidents" element={<Incidents />} />
        <Route path="/websites/:id/edit" element={<EditWebsite />} />
        <Route path="/websites/:id" element={<WebsiteDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
