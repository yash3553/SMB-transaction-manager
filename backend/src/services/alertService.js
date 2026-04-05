const { query } = require('../config/database');
const { getForecast } = require('./forecastService');

const getAlerts = async (companyId) => {
  const alerts = [];

  const [overdueRes, upcomingRes, forecastData] = await Promise.all([
    // Overdue invoices
    query(
      `SELECT id, invoice_number, client_name, total_amount, due_date
       FROM invoices
       WHERE company_id=$1 AND status='overdue'
       ORDER BY due_date ASC LIMIT 10`,
      [companyId]
    ),
    // Upcoming recurring transactions in next 7 days
    query(
      `SELECT id, description, amount, type, next_due_date, recurrence_interval
       FROM transactions
       WHERE company_id=$1 AND is_recurring=true
         AND next_due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
       ORDER BY next_due_date ASC`,
      [companyId]
    ),
    getForecast(companyId)
  ]);

  if (overdueRes.rows.length > 0) {
    alerts.push({
      type: 'overdue_invoices',
      severity: 'danger',
      title: `${overdueRes.rows.length} Overdue Invoice(s)`,
      message: `You have ${overdueRes.rows.length} overdue invoice(s) totalling ₹${overdueRes.rows.reduce((s, r) => s + parseFloat(r.total_amount), 0).toFixed(2)}`,
      data: overdueRes.rows
    });
  }

  if (forecastData.is_low_cash) {
    const thresholdDays = parseInt(process.env.LOW_CASH_THRESHOLD_DAYS) || 30;
    alerts.push({
      type: 'low_cash',
      severity: forecastData.days_remaining < 7 ? 'danger' : 'warning',
      title: 'Low Cash Warning',
      message: `At current burn rate, funds will last approximately ${forecastData.days_remaining} days`,
      data: {
        days_remaining: forecastData.days_remaining,
        current_balance: forecastData.current_balance
      }
    });
  }

  if (upcomingRes.rows.length > 0) {
    alerts.push({
      type: 'upcoming_payments',
      severity: 'info',
      title: `${upcomingRes.rows.length} Upcoming Payment(s)`,
      message: `${upcomingRes.rows.length} recurring payment(s) due in the next 7 days`,
      data: upcomingRes.rows
    });
  }

  return alerts;
};

module.exports = { getAlerts };
