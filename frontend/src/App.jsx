import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api, getToken, getUser, setSession, clearSession } from './api';
import { ToastProvider } from './components/Toast.jsx';
import Navbar from './components/Navbar.jsx';
import EventsPage from './pages/EventsPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [user, setUser] = useState(getUser());

  // If a token exists but no user object, drop the stale session
  useEffect(() => {
    if (getToken() && !user) clearSession();
  }, [user]);

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password });
    setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      <ToastProvider>
        <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#020617_60%)]">
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
            <Routes>
              <Route path="/" element={<EventsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/bookings"
                element={user ? <MyBookingsPage /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/admin"
                element={user?.role === 'admin' ? <AdminPage /> : <Navigate to="/login" replace />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
            BookIt — Event Ticket Booking System demo
          </footer>
        </div>
      </ToastProvider>
    </AuthContext.Provider>
  );
}
