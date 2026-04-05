import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response handler
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || { message: 'Network error' });
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register:       (data) => api.post('/auth/register', data),
  login:          (data) => api.post('/auth/login', data),
  me:             ()     => api.get('/auth/me'),
  updateProfile:  (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardApi = {
  getOverview: (params) => api.get('/dashboard/overview', { params }),
  getForecast: ()       => api.get('/dashboard/forecast'),
  getAlerts:   ()       => api.get('/dashboard/alerts')
};

// ─── Transactions ─────────────────────────────────────────────────────────────
export const transactionApi = {
  getAll:    (params) => api.get('/transactions', { params }),
  getOne:    (id)     => api.get(`/transactions/${id}`),
  getBalance: ()      => api.get('/transactions/balance'),
  create:    (data)   => api.post('/transactions', data),
  update:    (id, data) => api.put(`/transactions/${id}`, data),
  remove:    (id)     => api.delete(`/transactions/${id}`)
};

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoiceApi = {
  getAll:    (params) => api.get('/invoices', { params }),
  getOne:    (id)     => api.get(`/invoices/${id}`),
  getStats:  ()       => api.get('/invoices/stats'),
  create:    (data)   => api.post('/invoices', data),
  update:    (id, data) => api.put(`/invoices/${id}`, data),
  markPaid:  (id)     => api.patch(`/invoices/${id}/pay`),
  markUnpaid:(id)     => api.patch(`/invoices/${id}/unpay`),
  remove:    (id)     => api.delete(`/invoices/${id}`)
};

// ─── Categories ───────────────────────────────────────────────────────────────
export const categoryApi = {
  getAll:  (params) => api.get('/categories', { params }),
  create:  (data)   => api.post('/categories', data),
  update:  (id, data) => api.put(`/categories/${id}`, data),
  remove:  (id)     => api.delete(`/categories/${id}`)
};

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportApi = {
  getPL:               (params) => api.get('/reports/pl', { params }),
  getMonthlyPL:        (params) => api.get('/reports/pl/monthly', { params }),
  getGST:              (params) => api.get('/reports/gst', { params }),
  exportTransactions:  (params) => api.get('/reports/export/transactions', { params, responseType: 'blob' }),
  exportInvoices:      (params) => api.get('/reports/export/invoices', { params, responseType: 'blob' })
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const userApi = {
  getAll:  ()             => api.get('/users'),
  create:  (data)         => api.post('/users', data),
  update:  (id, data)     => api.put(`/users/${id}`, data),
  remove:  (id)           => api.delete(`/users/${id}`)
};

export default api;
