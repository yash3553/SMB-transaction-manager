export const formatCurrency = (amount, currency = 'INR') => {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).format(new Date(date));
};

export const formatDateInput = (date) => {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0];
};

export const getMonthName = (month) => {
  return new Date(2000, month - 1).toLocaleString('default', { month: 'short' });
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'paid':    return 'badge-success';
    case 'unpaid':  return 'badge-warning';
    case 'overdue': return 'badge-danger';
    default:        return 'badge-gray';
  }
};

export const getRoleBadgeClass = (role) => {
  switch (role) {
    case 'admin':      return 'badge-info';
    case 'accountant': return 'badge-success';
    case 'viewer':     return 'badge-gray';
    default:           return 'badge-gray';
  }
};

export const MONTHS = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec'
];

export const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i);

export const GST_RATES = [0, 5, 12, 18, 28];

export const RECURRENCE_INTERVALS = [
  { value: 'daily',   label: 'Daily' },
  { value: 'weekly',  label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly',  label: 'Yearly' }
];
