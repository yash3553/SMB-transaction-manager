import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NavItem = ({ to, icon, label, end }) => (
  <NavLink
    to={to}
    end={end}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
        isActive
          ? 'bg-primary-600 text-white shadow-sm'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
      }`
    }
  >
    <span className="text-lg">{icon}</span>
    <span>{label}</span>
  </NavLink>
);

const Sidebar = ({ onClose }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="flex flex-col h-full w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100 dark:border-gray-800">
        <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
          ₹
        </div>
        <div>
          <div className="font-bold text-gray-900 dark:text-white text-sm">CashFlow</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Manager</div>
        </div>
        {onClose && (
          <button onClick={onClose} className="ml-auto p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400">
            ✕
          </button>
        )}
      </div>

      {/* Company */}
      <div className="px-4 py-3 mx-3 mt-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
        <p className="text-xs text-primary-600 dark:text-primary-400 font-medium truncate">
          {user?.company_name || 'Your Company'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{user?.role?.toUpperCase()}</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider mb-2">
          Main
        </p>
        <NavItem to="/"            end icon="📊" label="Dashboard" />
        <NavItem to="/transactions"    icon="💳" label="Transactions" />
        <NavItem to="/invoices"        icon="🧾" label="Invoices" />

        <p className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider mt-4 mb-2">
          Analytics
        </p>
        <NavItem to="/reports"         icon="📈" label="Reports & P&L" />

        {isAdmin && (
          <>
            <p className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider mt-4 mb-2">
              Admin
            </p>
            <NavItem to="/users"       icon="👥" label="Team Members" />
          </>
        )}

        <p className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider mt-4 mb-2">
          Account
        </p>
        <NavItem to="/settings"        icon="⚙️" label="Settings" />
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-100 dark:border-gray-800 p-3">
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center text-primary-700 dark:text-primary-300 font-semibold text-sm">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-1.5 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
