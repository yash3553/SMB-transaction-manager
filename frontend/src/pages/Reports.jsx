import React, { useState } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import toast from 'react-hot-toast';
import { reportApi } from '../api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, getMonthName, downloadBlob, CURRENT_YEAR, YEARS } from '../utils/helpers';

const COLORS = ['#6366f1','#10b981','#ef4444','#f59e0b','#06b6d4','#8b5cf6','#ec4899','#14b8a6','#f97316','#84cc16'];

const Reports = () => {
  const [tab,     setTab]     = useState('pl');
  const [loading, setLoading] = useState(false);
  const [data,    setData]    = useState(null);

  const [plFilters, setPlFilters] = useState({
    start_date: `${CURRENT_YEAR}-01-01`,
    end_date: `${CURRENT_YEAR}-12-31`
  });
  const [monthlyYear, setMonthlyYear] = useState(CURRENT_YEAR);
  const [gstFilters,  setGstFilters]  = useState({
    start_date: `${CURRENT_YEAR}-01-01`,
    end_date: `${CURRENT_YEAR}-12-31`
  });

  const load = async () => {
    setLoading(true);
    try {
      if (tab === 'pl') {
        const res = await reportApi.getPL(plFilters);
        setData(res.data);
      } else if (tab === 'monthly') {
        const res = await reportApi.getMonthlyPL({ year: monthlyYear });
        setData(res.data);
      } else if (tab === 'gst') {
        const res = await reportApi.getGST(gstFilters);
        setData(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = async (type) => {
    try {
      const params = type === 'invoices' ? {} : plFilters;
      const blob = type === 'invoices'
        ? await reportApi.exportInvoices(params)
        : await reportApi.exportTransactions(params);
      downloadBlob(blob, `${type}_${Date.now()}.csv`);
      toast.success('Export downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  const TABS = [
    { id: 'pl',      label: 'P&L Report' },
    { id: 'monthly', label: 'Monthly P&L' },
    { id: 'gst',     label: 'GST Report' }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Export buttons */}
      <div className="flex gap-3 justify-end">
        <button onClick={() => exportCSV('transactions')} className="btn-outline text-sm">
          ⬇ Export Transactions CSV
        </button>
        <button onClick={() => exportCSV('invoices')} className="btn-outline text-sm">
          ⬇ Export Invoices CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 w-fit">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setData(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t.id
                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* P&L Report */}
      {tab === 'pl' && (
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="label">From</label>
                <input type="date" className="input w-40" value={plFilters.start_date}
                  onChange={e => setPlFilters(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div>
                <label className="label">To</label>
                <input type="date" className="input w-40" value={plFilters.end_date}
                  onChange={e => setPlFilters(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <button onClick={load} disabled={loading} className="btn-primary">
                {loading ? 'Loading...' : 'Generate Report'}
              </button>
            </div>
          </div>

          {loading && <LoadingSpinner fullPage />}

          {data && !loading && (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Income</p>
                  <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(data.summary.total_income)}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Expenses</p>
                  <p className="text-xl font-bold text-red-500 mt-1">{formatCurrency(data.summary.total_expenses)}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Net Profit</p>
                  <p className={`text-xl font-bold mt-1 ${data.summary.net_profit >= 0 ? 'text-primary-600' : 'text-red-500'}`}>
                    {formatCurrency(data.summary.net_profit)}
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Profit Margin</p>
                  <p className={`text-xl font-bold mt-1 ${data.summary.profit_margin >= 0 ? 'text-primary-600' : 'text-red-500'}`}>
                    {data.summary.profit_margin}%
                  </p>
                </div>
              </div>

              {/* GST Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">GST Collected</p>
                  <p className="text-lg font-bold text-blue-600 mt-1">{formatCurrency(data.summary.gst_collected)}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">GST Paid (Input)</p>
                  <p className="text-lg font-bold text-orange-500 mt-1">{formatCurrency(data.summary.gst_paid)}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Net GST Liability</p>
                  <p className={`text-lg font-bold mt-1 ${data.summary.gst_liability >= 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    {formatCurrency(data.summary.gst_liability)}
                  </p>
                </div>
              </div>

              {/* Category Breakdown */}
              {data.category_breakdown?.length > 0 && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="card p-5">
                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">Category Breakdown</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-800 text-left">
                            <th className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400">Category</th>
                            <th className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400">Type</th>
                            <th className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 text-right">Amount</th>
                            <th className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 text-right">Count</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                          {data.category_breakdown.map((c, i) => (
                            <tr key={i}>
                              <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{c.category || 'Uncategorised'}</td>
                              <td className="px-3 py-2">
                                <span className={`badge ${c.type === 'income' ? 'badge-success' : 'badge-danger'}`}>{c.type}</span>
                              </td>
                              <td className={`px-3 py-2 text-right font-semibold ${c.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                                {formatCurrency(c.total)}
                              </td>
                              <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400">{c.count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card p-5">
                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">Expense Distribution</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={data.category_breakdown.filter(c => c.type === 'expense').slice(0, 8)}
                          dataKey="total"
                          nameKey="category"
                          cx="50%" cy="50%"
                          outerRadius={90}
                          label={({ category, percent }) => `${category?.substring(0,10)}: ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {data.category_breakdown.filter(c => c.type === 'expense').map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatCurrency(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Monthly P&L */}
      {tab === 'monthly' && (
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex gap-3 items-end">
              <div>
                <label className="label">Year</label>
                <select className="input w-28" value={monthlyYear} onChange={e => setMonthlyYear(parseInt(e.target.value))}>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <button onClick={load} disabled={loading} className="btn-primary">
                {loading ? 'Loading...' : 'Generate'}
              </button>
            </div>
          </div>

          {loading && <LoadingSpinner fullPage />}

          {data && !loading && (
            <>
              <div className="card p-5">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">Monthly P&L ({monthlyYear})</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.map(d => ({
                    month: getMonthName(d.month),
                    Income: parseFloat(d.income),
                    Expenses: parseFloat(d.expenses),
                    Profit: parseFloat(d.profit)
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={v => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="Income"   fill="#10b981" radius={[3,3,0,0]} />
                    <Bar dataKey="Expenses" fill="#ef4444" radius={[3,3,0,0]} />
                    <Bar dataKey="Profit"   fill="#6366f1" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800 text-left">
                        {['Month','Income','Expenses','Profit','GST Collected','GST Paid','GST Liability'].map(h => (
                          <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {data.map((d, i) => (
                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{getMonthName(d.month)} {d.year}</td>
                          <td className="px-4 py-2.5 text-emerald-600 font-medium">{formatCurrency(d.income)}</td>
                          <td className="px-4 py-2.5 text-red-500 font-medium">{formatCurrency(d.expenses)}</td>
                          <td className={`px-4 py-2.5 font-semibold ${d.profit >= 0 ? 'text-primary-600' : 'text-red-500'}`}>{formatCurrency(d.profit)}</td>
                          <td className="px-4 py-2.5 text-blue-500">{formatCurrency(d.gst_collected)}</td>
                          <td className="px-4 py-2.5 text-orange-500">{formatCurrency(d.gst_paid)}</td>
                          <td className={`px-4 py-2.5 font-medium ${d.gst_liability >= 0 ? 'text-red-500' : 'text-emerald-600'}`}>{formatCurrency(d.gst_liability)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* GST Report */}
      {tab === 'gst' && (
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="label">From</label>
                <input type="date" className="input w-40" value={gstFilters.start_date}
                  onChange={e => setGstFilters(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div>
                <label className="label">To</label>
                <input type="date" className="input w-40" value={gstFilters.end_date}
                  onChange={e => setGstFilters(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <button onClick={load} disabled={loading} className="btn-primary">
                {loading ? 'Loading...' : 'Generate GST Report'}
              </button>
            </div>
          </div>

          {loading && <LoadingSpinner fullPage />}

          {data && !loading && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="card p-5">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">GST on Transactions</h3>
                {data.transactions?.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No GST transactions in this period</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800 text-left">
                        <th className="px-3 py-2 text-xs font-medium text-gray-500">Type</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500">GST Rate</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">Base</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">GST</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {data.transactions?.map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2"><span className={`badge ${r.type === 'income' ? 'badge-success' : 'badge-danger'}`}>{r.type}</span></td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{r.gst_rate}%</td>
                          <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(r.base_amount)}</td>
                          <td className="px-3 py-2 text-right font-medium text-blue-600">{formatCurrency(r.gst_total)}</td>
                          <td className="px-3 py-2 text-right text-gray-500">{r.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="card p-5">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-4">GST on Invoices</h3>
                {data.invoices?.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No GST invoices in this period</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800 text-left">
                        <th className="px-3 py-2 text-xs font-medium text-gray-500">GST Rate</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">Base</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">GST</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">Total</th>
                        <th className="px-3 py-2 text-xs font-medium text-gray-500 text-right">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {data.invoices?.map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{r.gst_rate}%</td>
                          <td className="px-3 py-2 text-right">{formatCurrency(r.base_amount)}</td>
                          <td className="px-3 py-2 text-right text-blue-600 font-medium">{formatCurrency(r.gst_total)}</td>
                          <td className="px-3 py-2 text-right font-semibold">{formatCurrency(r.total_with_gst)}</td>
                          <td className="px-3 py-2 text-right text-gray-500">{r.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
