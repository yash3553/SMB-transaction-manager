import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

import Sidebar from './components/common/Sidebar';
import Header  from './components/common/Header';
import LoadingSpinner from './components/common/LoadingSpinner';

import Login        from './pages/Login';
import Register     from './pages/Register';
import Dashboard    from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Invoices     from './pages/Invoices';
import Reports      from './pages/Reports';
import Users        from './pages/Users';
import Settings     from './pages/Settings';

const PAGE_TITLES = {
  '/':            'Dashboard',
  '/transactions':'Transactions',
  '/invoices':    'Invoices',
  '/reports':     'Reports & P&L',
  '/users':       'Team Members',
  '/settings':    'Settings'
};

const ProtectedLayout = () => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  const [mobileSidebar, setMobileSidebar] = useState(false);

  if (loading) return <div className="h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (!user)   return <Navigate to="/login" state={{ from: location }} replace />;

  const title = PAGE_TITLES[location.pathname] || 'CashFlow Manager';

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileSidebar && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileSidebar(false)} />
          <div className="relative w-64 h-full">
            <Sidebar onClose={() => setMobileSidebar(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title={title} onMenuClick={() => setMobileSidebar(true)} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/invoices"    element={<Invoices />} />
            <Route path="/reports"     element={<Reports />} />
            <Route path="/users"       element={isAdmin ? <Users /> : <Navigate to="/" replace />} />
            <Route path="/settings"    element={<Settings />} />
            <Route path="*"            element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (user)    return <Navigate to="/" replace />;
  return children;
};

const App = () => (
  <BrowserRouter>
    <ThemeProvider>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: 'var(--toast-bg, #fff)',
              color:      'var(--toast-color, #111827)',
              fontSize:   '14px',
              boxShadow:  '0 4px 12px rgba(0,0,0,0.15)'
            }
          }}
        />
        <Routes>
          <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/*"        element={<ProtectedLayout />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);

export default App;
