import React, { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { dashboardApi } from '../../api';

const Header = ({ title, onMenuClick }) => {
  const { dark, toggle } = useTheme();
  const [alerts, setAlerts] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);

  useEffect(() => {
    dashboardApi.getAlerts()
      .then(res => setAlerts(res.data || []))
      .catch(() => {});
  }, []);

  const dangerCount = alerts.filter(a => a.severity === 'danger').length;
  const totalCount  = alerts.length;

  return (
    <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center gap-4 px-6 sticky top-0 z-30">
      {/* Mobile menu button */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <h1 className="text-lg font-semibold text-gray-900 dark:text-white flex-1">{title}</h1>

      <div className="flex items-center gap-2">
        {/* Alerts bell */}
        <div className="relative">
          <button
            onClick={() => setShowAlerts(!showAlerts)}
            className="relative p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {totalCount > 0 && (
              <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-white text-xs flex items-center justify-center font-bold ${dangerCount > 0 ? 'bg-red-500' : 'bg-amber-500'}`}>
                {totalCount}
              </span>
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 top-10 w-80 card shadow-xl z-50 overflow-hidden">
              <div className="p-3 border-b border-gray-100 dark:border-gray-800">
                <p className="font-semibold text-sm text-gray-900 dark:text-white">Notifications</p>
              </div>
              {alerts.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">All clear!</div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
                  {alerts.map((alert, i) => (
                    <div key={i} className={`p-3 ${alert.severity === 'danger' ? 'bg-red-50 dark:bg-red-900/10' : alert.severity === 'warning' ? 'bg-amber-50 dark:bg-amber-900/10' : 'bg-blue-50 dark:bg-blue-900/10'}`}>
                      <p className="text-xs font-semibold text-gray-900 dark:text-white">{alert.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{alert.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dark mode toggle */}
        <button
          onClick={toggle}
          className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title={dark ? 'Light mode' : 'Dark mode'}
        >
          {dark ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
      </div>

      {/* Close alert dropdown on outside click */}
      {showAlerts && (
        <div className="fixed inset-0 z-40" onClick={() => setShowAlerts(false)} />
      )}
    </header>
  );
};

export default Header;
