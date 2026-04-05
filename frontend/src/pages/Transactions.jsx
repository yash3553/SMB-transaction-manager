import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { transactionApi, categoryApi } from '../api';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { formatCurrency, formatDate, formatDateInput, GST_RATES, RECURRENCE_INTERVALS } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const TransactionForm = ({ initial, categories, onSubmit, loading }) => {
  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm({
    defaultValues: initial || { type: 'expense', gst_rate: 0, date: new Date().toISOString().split('T')[0] }
  });
  const isRecurring = watch('is_recurring');
  const type = watch('type');

  useEffect(() => { if (initial) reset(initial); }, [initial]);

  const filteredCats = categories.filter(c => c.type === type || c.type === 'both');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Type</label>
          <select {...register('type')} className="input">
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div>
          <label className="label">Amount (₹)</label>
          <input
            {...register('amount', { required: 'Amount required', valueAsNumber: true, min: { value: 0.01, message: 'Must be > 0' } })}
            type="number" step="0.01" min="0" className="input" placeholder="0.00"
          />
          {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
        </div>
      </div>

      <div>
        <label className="label">Description</label>
        <input {...register('description', { required: 'Description required' })} className="input" placeholder="What is this for?" />
        {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Category</label>
          <select {...register('category_id')} className="input">
            <option value="">— None —</option>
            {filteredCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Date</label>
          <input {...register('date', { required: 'Date required' })} type="date" className="input" />
          {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">GST Rate (%)</label>
          <select {...register('gst_rate', { valueAsNumber: true })} className="input">
            {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
          </select>
        </div>
        <div className="flex flex-col justify-end">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input {...register('is_recurring')} type="checkbox" className="w-4 h-4 rounded accent-primary-600" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Recurring</span>
          </label>
        </div>
      </div>

      {isRecurring && (
        <div>
          <label className="label">Recurrence Interval</label>
          <select {...register('recurrence_interval')} className="input">
            {RECURRENCE_INTERVALS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
      )}

      <div>
        <label className="label">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
        <textarea {...register('notes')} rows={2} className="input resize-none" placeholder="Additional notes..." />
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Update Transaction' : 'Add Transaction'}
        </button>
      </div>
    </form>
  );
};

const Transactions = () => {
  const { canEdit } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [pagination,   setPagination]   = useState(null);
  const [categories,   setCategories]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [formLoading,  setFormLoading]  = useState(false);
  const [showModal,    setShowModal]    = useState(false);
  const [editTx,       setEditTx]       = useState(null);
  const [deleteTx,     setDeleteTx]     = useState(null);
  const [filters,      setFilters]      = useState({ page: 1, limit: 20 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txRes, catRes] = await Promise.all([
        transactionApi.getAll(filters),
        categoryApi.getAll()
      ]);
      setTransactions(txRes.data.transactions);
      setPagination(txRes.data.pagination);
      setCategories(catRes.data);
    } catch (err) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (data) => {
    setFormLoading(true);
    try {
      if (editTx) {
        await transactionApi.update(editTx.id, data);
        toast.success('Transaction updated');
      } else {
        await transactionApi.create(data);
        toast.success('Transaction added');
      }
      setShowModal(false);
      setEditTx(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    setFormLoading(true);
    try {
      await transactionApi.remove(deleteTx.id);
      toast.success('Transaction deleted');
      setDeleteTx(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setFormLoading(false);
    }
  };

  const openEdit = (tx) => {
    setEditTx({ ...tx, date: formatDateInput(tx.date), gst_rate: parseFloat(tx.gst_rate) || 0 });
    setShowModal(true);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-2 flex-1 flex-wrap">
          <select
            className="input w-32"
            value={filters.type || ''}
            onChange={e => setFilters(f => ({ ...f, type: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <input
            type="date"
            className="input w-36"
            value={filters.start_date || ''}
            onChange={e => setFilters(f => ({ ...f, start_date: e.target.value || undefined, page: 1 }))}
          />
          <input
            type="date"
            className="input w-36"
            value={filters.end_date || ''}
            onChange={e => setFilters(f => ({ ...f, end_date: e.target.value || undefined, page: 1 }))}
          />
          <input
            type="text"
            className="input flex-1 min-w-32"
            placeholder="Search..."
            value={filters.search || ''}
            onChange={e => setFilters(f => ({ ...f, search: e.target.value || undefined, page: 1 }))}
          />
        </div>
        {canEdit && (
          <button
            onClick={() => { setEditTx(null); setShowModal(true); }}
            className="btn-primary whitespace-nowrap"
          >
            + Add Transaction
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner fullPage />
        ) : transactions.length === 0 ? (
          <EmptyState
            icon="💳"
            title="No transactions found"
            description="Start by adding your first income or expense transaction"
            action={canEdit && <button onClick={() => { setEditTx(null); setShowModal(true); }} className="btn-primary">Add Transaction</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/60 text-left">
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Date</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Description</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Category</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Type</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400 text-right">Amount</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400 text-right">GST</th>
                    {canEdit && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {transactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">{formatDate(tx.date)}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 dark:text-white max-w-xs truncate">{tx.description}</div>
                        {tx.is_recurring && (
                          <span className="text-xs text-primary-600 dark:text-primary-400">↻ {tx.recurrence_interval}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {tx.category_name ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tx.category_color }} />
                            {tx.category_name}
                          </span>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${tx.type === 'income' ? 'badge-success' : 'badge-danger'}`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 dark:text-gray-400 text-xs">
                        {tx.gst_rate > 0 ? `${tx.gst_rate}% (${formatCurrency(tx.gst_amount)})` : '—'}
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex gap-1 justify-end">
                            <button onClick={() => openEdit(tx)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20">
                              ✏️
                            </button>
                            <button onClick={() => setDeleteTx(tx)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
                              🗑️
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Page {pagination.page} of {pagination.pages} · {pagination.total} total
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
                    className="btn-outline text-xs px-3 py-1 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <button
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
                    className="btn-outline text-xs px-3 py-1 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditTx(null); }}
        title={editTx ? 'Edit Transaction' : 'Add Transaction'}
        size="md"
      >
        <TransactionForm
          initial={editTx}
          categories={categories}
          onSubmit={handleSubmit}
          loading={formLoading}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteTx}
        onClose={() => setDeleteTx(null)}
        onConfirm={handleDelete}
        loading={formLoading}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTx?.description}"? This action cannot be undone.`}
      />
    </div>
  );
};

export default Transactions;
