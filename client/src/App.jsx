import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AddWebsite from './pages/AddWebsite.jsx';
import EditWebsite from './pages/EditWebsite.jsx';
import WebsiteDetail from './pages/WebsiteDetail.jsx';
import Profile from './pages/Profile.jsx';
import Incidents from './pages/Incidents.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/websites/add"
            element={
              <ProtectedRoute>
                <AddWebsite />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents"
            element={
              <ProtectedRoute>
                <Incidents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/websites/:id/edit"
            element={
              <ProtectedRoute>
                <EditWebsite />
              </ProtectedRoute>
            }
          />
          <Route
            path="/websites/:id"
            element={
              <ProtectedRoute>
                <WebsiteDetail />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}