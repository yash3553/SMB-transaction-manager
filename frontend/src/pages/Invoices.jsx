import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { invoiceApi } from '../api';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { formatCurrency, formatDate, formatDateInput, getStatusBadgeClass, GST_RATES } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const InvoiceForm = ({ initial, onSubmit, loading }) => {
  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm({
    defaultValues: initial || {
      gst_rate: 18,
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    }
  });
  const amount   = parseFloat(watch('amount') || 0);
  const gst_rate = parseFloat(watch('gst_rate') || 0);
  const gstAmt   = Math.round(amount * gst_rate) / 100;
  const total    = amount + gstAmt;

  useEffect(() => { if (initial) reset(initial); }, [initial]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label">Client Name</label>
          <input {...register('client_name', { required: 'Client name required' })} className="input" placeholder="Acme Corporation" />
          {errors.client_name && <p className="text-red-500 text-xs mt-1">{errors.client_name.message}</p>}
        </div>
        <div>
          <label className="label">Client Email <span className="text-gray-400 font-normal">(optional)</span></label>
          <input {...register('client_email')} type="email" className="input" placeholder="billing@client.com" />
        </div>
        <div>
          <label className="label">Client Phone <span className="text-gray-400 font-normal">(optional)</span></label>
          <input {...register('client_phone')} className="input" placeholder="+91-9876543210" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Amount (₹)</label>
          <input
            {...register('amount', { required: 'Amount required', valueAsNumber: true, min: { value: 0.01, message: 'Must be > 0' } })}
            type="number" step="0.01" min="0" className="input" placeholder="0.00"
          />
          {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
        </div>
        <div>
          <label className="label">GST Rate (%)</label>
          <select {...register('gst_rate', { valueAsNumber: true })} className="input">
            {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
          </select>
        </div>
      </div>

      {/* GST summary */}
      {amount > 0 && (
        <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <p className="text-gray-500 dark:text-gray-400">Base</p>
            <p className="font-semibold text-gray-900 dark:text-white mt-0.5">{formatCurrency(amount)}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">GST ({gst_rate}%)</p>
            <p className="font-semibold text-gray-900 dark:text-white mt-0.5">{formatCurrency(gstAmt)}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">Total</p>
            <p className="font-bold text-primary-600 dark:text-primary-400 mt-0.5">{formatCurrency(total)}</p>
          </div>
        </div>
      )}

      <div>
        <label className="label">Due Date</label>
        <input {...register('due_date', { required: 'Due date required' })} type="date" className="input" />
        {errors.due_date && <p className="text-red-500 text-xs mt-1">{errors.due_date.message}</p>}
      </div>

      <div>
        <label className="label">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
        <textarea {...register('notes')} rows={2} className="input resize-none" placeholder="Terms, payment instructions..." />
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Update Invoice' : 'Create Invoice'}
        </button>
      </div>
    </form>
  );
};

const Invoices = () => {
  const { canEdit } = useAuth();
  const [invoices,    setInvoices]    = useState([]);
  const [stats,       setStats]       = useState(null);
  const [pagination,  setPagination]  = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [showModal,   setShowModal]   = useState(false);
  const [editInv,     setEditInv]     = useState(null);
  const [deleteInv,   setDeleteInv]   = useState(null);
  const [filters,     setFilters]     = useState({ page: 1, limit: 20 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, statsRes] = await Promise.all([
        invoiceApi.getAll(filters),
        invoiceApi.getStats()
      ]);
      setInvoices(invRes.data.invoices);
      setPagination(invRes.data.pagination);
      setStats(statsRes.data);
    } catch (err) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (data) => {
    setFormLoading(true);
    try {
      if (editInv) {
        await invoiceApi.update(editInv.id, data);
        toast.success('Invoice updated');
      } else {
        await invoiceApi.create(data);
        toast.success('Invoice created');
      }
      setShowModal(false);
      setEditInv(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setFormLoading(false);
    }
  };

  const handleMarkPaid = async (inv) => {
    try {
      await invoiceApi.markPaid(inv.id);
      toast.success('Invoice marked as paid');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to update');
    }
  };

  const handleMarkUnpaid = async (inv) => {
    try {
      await invoiceApi.markUnpaid(inv.id);
      toast.success('Invoice marked as unpaid');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to update');
    }
  };

  const handleDelete = async () => {
    setFormLoading(true);
    try {
      await invoiceApi.remove(deleteInv.id);
      toast.success('Invoice deleted');
      setDeleteInv(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setFormLoading(false);
    }
  };

  const openEdit = (inv) => {
    setEditInv({ ...inv, due_date: formatDateInput(inv.due_date), gst_rate: parseFloat(inv.gst_rate) || 0 });
    setShowModal(true);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">Paid</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(stats.paid_amount)}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{stats.paid_count} invoices</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">Pending</p>
            <p className="text-xl font-bold text-amber-500 mt-1">{formatCurrency(stats.unpaid_amount)}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{stats.unpaid_count} invoices</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">Overdue</p>
            <p className="text-xl font-bold text-red-500 mt-1">{formatCurrency(stats.overdue_amount)}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{stats.overdue_count} invoices</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <select
          className="input w-36"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="overdue">Overdue</option>
        </select>
        <input
          type="text"
          className="input flex-1 min-w-40"
          placeholder="Search client..."
          value={filters.client_name || ''}
          onChange={e => setFilters(f => ({ ...f, client_name: e.target.value || undefined, page: 1 }))}
        />
        {canEdit && (
          <button onClick={() => { setEditInv(null); setShowModal(true); }} className="btn-primary ml-auto">
            + Create Invoice
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner fullPage />
        ) : invoices.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="No invoices found"
            description="Create your first invoice to start tracking payments"
            action={canEdit && <button onClick={() => { setEditInv(null); setShowModal(true); }} className="btn-primary">Create Invoice</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/60 text-left">
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Invoice #</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Client</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Due Date</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Status</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400 text-right">Amount</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400 text-right">GST</th>
                    <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400 text-right">Total</th>
                    {canEdit && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {invoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-400">{inv.invoice_number}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white">{inv.client_name}</p>
                        {inv.client_email && <p className="text-xs text-gray-500 dark:text-gray-400">{inv.client_email}</p>}
                      </td>
                      <td className={`px-4 py-3 text-sm whitespace-nowrap ${inv.status === 'overdue' ? 'text-red-500 font-medium' : 'text-gray-500 dark:text-gray-400'}`}>
                        {formatDate(inv.due_date)}
                        {inv.status === 'overdue' && <span className="ml-1 text-xs">⚠️</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${getStatusBadgeClass(inv.status)}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900 dark:text-white">{formatCurrency(inv.amount)}</td>
                      <td className="px-4 py-3 text-right text-gray-500 dark:text-gray-400 text-xs">
                        {inv.gst_rate > 0 ? `${inv.gst_rate}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">{formatCurrency(inv.total_amount)}</td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex gap-1 justify-end">
                            {inv.status !== 'paid' ? (
                              <button
                                onClick={() => handleMarkPaid(inv)}
                                className="px-2 py-1 text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-lg hover:bg-emerald-100 transition-colors font-medium"
                              >
                                Mark Paid
                              </button>
                            ) : (
                              <button
                                onClick={() => handleMarkUnpaid(inv)}
                                className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                              >
                                Unpaid
                              </button>
                            )}
                            <button onClick={() => openEdit(inv)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg">✏️</button>
                            <button onClick={() => setDeleteInv(inv)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg">🗑️</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && pagination.pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Page {pagination.page} of {pagination.pages} · {pagination.total} total
                </p>
                <div className="flex gap-2">
                  <button disabled={pagination.page <= 1} onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))} className="btn-outline text-xs px-3 py-1 disabled:opacity-40">← Prev</button>
                  <button disabled={pagination.page >= pagination.pages} onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))} className="btn-outline text-xs px-3 py-1 disabled:opacity-40">Next →</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditInv(null); }} title={editInv ? 'Edit Invoice' : 'Create Invoice'} size="md">
        <InvoiceForm initial={editInv} onSubmit={handleSubmit} loading={formLoading} />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteInv}
        onClose={() => setDeleteInv(null)}
        onConfirm={handleDelete}
        loading={formLoading}
        title="Delete Invoice"
        message={`Delete invoice ${deleteInv?.invoice_number} for ${deleteInv?.client_name}?`}
      />
    </div>
  );
};

export default Invoices;
