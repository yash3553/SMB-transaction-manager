import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { dashboardApi } from '../api';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, formatDate, getMonthName, CURRENT_YEAR, YEARS } from '../utils/helpers';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 shadow-lg text-xs">
      <p className="font-semibold mb-2 text-gray-900 dark:text-white">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-500 dark:text-gray-400">{p.name}:</span>
          <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

const Dashboard = () => {
  const [data,     setData]     = useState(null);
  const [forecast, setForecast] = useState(null);
  const [alerts,   setAlerts]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [year,     setYear]     = useState(CURRENT_YEAR);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      dashboardApi.getOverview({ year }),
      dashboardApi.getForecast(),
      dashboardApi.getAlerts()
    ]).then(([overviewRes, forecastRes, alertsRes]) => {
      setData(overviewRes.data);
      setForecast(forecastRes.data);
      setAlerts(alertsRes.data || []);
    }).finally(() => setLoading(false));
  }, [year]);

  if (loading) return <LoadingSpinner fullPage />;

  const { balance, invoice_stats, monthly_data = [], recent_transactions = [] } = data || {};

  // Fill all 12 months
  const chartData = Array.from({ length: 12 }, (_, i) => {
    const m = monthly_data.find(d => d.month === i + 1);
    return {
      name: getMonthName(i + 1),
      Income:   parseFloat(m?.income || 0),
      Expenses: parseFloat(m?.expenses || 0),
      Profit:   parseFloat(m?.income || 0) - parseFloat(m?.expenses || 0)
    };
  });

  return (
    <div className="p-6 space-y-6">
      {/* Alerts Banner */}
      {alerts.filter(a => a.severity === 'danger').map((alert, i) => (
        <div key={i} className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <span className="text-red-500 text-lg">⚠️</span>
          <div>
            <p className="font-semibold text-sm text-red-800 dark:text-red-300">{alert.title}</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{alert.message}</p>
          </div>
        </div>
      ))}

      {/* Year selector */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Financial Overview</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">All-time snapshot + {year} monthly breakdown</p>
        </div>
        <select
          value={year}
          onChange={e => setYear(parseInt(e.target.value))}
          className="input w-28 text-sm"
        >
          {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Income"
          value={formatCurrency(balance?.total_income)}
          icon="📈"
          color="green"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(balance?.total_expenses)}
          icon="📉"
          color="red"
        />
        <StatCard
          title="Net Balance"
          value={formatCurrency(balance?.net_balance)}
          icon="💰"
          color={balance?.net_balance >= 0 ? 'primary' : 'red'}
        />
        <StatCard
          title="Outstanding Invoices"
          value={formatCurrency(parseFloat(invoice_stats?.unpaid_amount || 0) + parseFloat(invoice_stats?.overdue_amount || 0))}
          subtitle={`${invoice_stats?.overdue_count || 0} overdue`}
          icon="🧾"
          color="amber"
        />
      </div>

      {/* Invoice stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{invoice_stats?.paid_count || 0}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Paid Invoices</p>
          <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">{formatCurrency(invoice_stats?.paid_amount)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-500">{invoice_stats?.unpaid_count || 0}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Unpaid Invoices</p>
          <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">{formatCurrency(invoice_stats?.unpaid_amount)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-500">{invoice_stats?.overdue_count || 0}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Overdue Invoices</p>
          <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">{formatCurrency(invoice_stats?.overdue_amount)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Area Chart */}
        <div className="xl:col-span-2 card p-5">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">Monthly Income vs Expenses ({year})</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Area type="monotone" dataKey="Income"   stroke="#10b981" fill="url(#incomeGrad)"  strokeWidth={2} />
              <Area type="monotone" dataKey="Expenses" stroke="#ef4444" fill="url(#expenseGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Cash Forecast */}
        <div className="card p-5 flex flex-col gap-4">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Cash Flow Forecast</h3>

          {forecast && (
            <>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Current Balance</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(forecast.current_balance)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Avg Daily Expense</span>
                  <span className="font-semibold text-red-500">{formatCurrency(forecast.avg_daily_expense)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Avg Daily Income</span>
                  <span className="font-semibold text-emerald-500">{formatCurrency(forecast.avg_daily_income)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Receivables</span>
                  <span className="font-semibold text-blue-500">{formatCurrency(forecast.receivables)}</span>
                </div>
              </div>

              <div className={`p-3 rounded-xl text-center ${
                forecast.is_low_cash
                  ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                  : forecast.runway === 'growing'
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
              }`}>
                {forecast.runway === 'growing' ? (
                  <>
                    <p className="text-2xl font-bold text-emerald-600">Growing</p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">Positive cash flow trend</p>
                  </>
                ) : (
                  <>
                    <p className={`text-2xl font-bold ${forecast.is_low_cash ? 'text-red-600' : 'text-blue-600'}`}>
                      {forecast.days_remaining ?? '∞'} days
                    </p>
                    <p className={`text-xs mt-0.5 ${forecast.is_low_cash ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'}`}>
                      {forecast.is_low_cash ? '⚠️ Low cash warning' : 'Runway at current burn rate'}
                    </p>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">6-Month Projection</p>
                {forecast.projections?.slice(0, 3).map((p, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400">{p.month}</span>
                    <span className={`font-medium ${p.projected_balance >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {formatCurrency(p.projected_balance)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Profit Bar Chart */}
      <div className="card p-5">
        <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">Monthly Profit / Loss ({year})</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="Profit" radius={[4, 4, 0, 0]}
              fill="#6366f1"
              label={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Transactions */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Recent Transactions</h3>
        </div>
        <div className="divide-y divide-gray-50 dark:divide-gray-800">
          {recent_transactions.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">No transactions yet</p>
          ) : (
            recent_transactions.map(tx => (
              <div key={tx.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${
                  tx.type === 'income'
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                    : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
                }`}>
                  {tx.type === 'income' ? '▲' : '▼'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{tx.description}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{tx.category_name || 'Uncategorised'} · {formatDate(tx.date)}</p>
                </div>
                <p className={`text-sm font-semibold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
