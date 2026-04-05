const { query } = require('../config/database');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs   = require('fs');
const os   = require('os');

const getPLReport = async (companyId, startDate, endDate) => {
  const [summaryRes, categoryRes] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses,
         COALESCE(SUM(CASE WHEN type='income' THEN gst_amount ELSE 0 END), 0) AS gst_collected,
         COALESCE(SUM(CASE WHEN type='expense' THEN gst_amount ELSE 0 END), 0) AS gst_paid
       FROM transactions
       WHERE company_id=$1 AND date BETWEEN $2 AND $3`,
      [companyId, startDate, endDate]
    ),
    query(
      `SELECT
         c.name AS category, t.type,
         COALESCE(SUM(t.amount), 0) AS total,
         COALESCE(SUM(t.gst_amount), 0) AS gst_total,
         COUNT(*) AS count
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.company_id=$1 AND t.date BETWEEN $2 AND $3
       GROUP BY c.name, t.type
       ORDER BY total DESC`,
      [companyId, startDate, endDate]
    )
  ]);

  const s = summaryRes.rows[0];
  const totalIncome   = parseFloat(s.total_income);
  const totalExpenses = parseFloat(s.total_expenses);
  const netProfit     = totalIncome - totalExpenses;
  const gstCollected  = parseFloat(s.gst_collected);
  const gstPaid       = parseFloat(s.gst_paid);

  return {
    period: { start_date: startDate, end_date: endDate },
    summary: {
      total_income:   totalIncome,
      total_expenses: totalExpenses,
      net_profit:     netProfit,
      profit_margin:  totalIncome ? Math.round((netProfit / totalIncome) * 10000) / 100 : 0,
      gst_collected:  gstCollected,
      gst_paid:       gstPaid,
      gst_liability:  gstCollected - gstPaid
    },
    category_breakdown: categoryRes.rows
  };
};

const getMonthlyPL = async (companyId, year) => {
  const res = await query(
    `SELECT
       EXTRACT(MONTH FROM date)::int AS month,
       EXTRACT(YEAR FROM date)::int AS year,
       COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses,
       COALESCE(SUM(CASE WHEN type='income' THEN gst_amount ELSE 0 END), 0) AS gst_collected,
       COALESCE(SUM(CASE WHEN type='expense' THEN gst_amount ELSE 0 END), 0) AS gst_paid
     FROM transactions
     WHERE company_id=$1 AND EXTRACT(YEAR FROM date)=$2
     GROUP BY year, month ORDER BY month`,
    [companyId, year]
  );

  return res.rows.map(r => ({
    ...r,
    income:   parseFloat(r.income),
    expenses: parseFloat(r.expenses),
    profit:   parseFloat(r.income) - parseFloat(r.expenses),
    gst_collected: parseFloat(r.gst_collected),
    gst_paid: parseFloat(r.gst_paid),
    gst_liability: parseFloat(r.gst_collected) - parseFloat(r.gst_paid)
  }));
};

const getGSTReport = async (companyId, startDate, endDate) => {
  const [txRes, invRes] = await Promise.all([
    query(
      `SELECT type, gst_rate,
         SUM(amount) AS base_amount,
         SUM(gst_amount) AS gst_total,
         COUNT(*) AS count
       FROM transactions
       WHERE company_id=$1 AND date BETWEEN $2 AND $3 AND gst_rate > 0
       GROUP BY type, gst_rate ORDER BY gst_rate`,
      [companyId, startDate, endDate]
    ),
    query(
      `SELECT gst_rate,
         SUM(amount) AS base_amount,
         SUM(gst_amount) AS gst_total,
         SUM(total_amount) AS total_with_gst,
         COUNT(*) AS count
       FROM invoices
       WHERE company_id=$1 AND due_date BETWEEN $2 AND $3 AND gst_rate > 0
       GROUP BY gst_rate ORDER BY gst_rate`,
      [companyId, startDate, endDate]
    )
  ]);

  return {
    period:         { start_date: startDate, end_date: endDate },
    transactions:   txRes.rows,
    invoices:       invRes.rows
  };
};

const exportTransactionsCSV = async (companyId, filters = {}) => {
  const conditions = ['t.company_id = $1'];
  const params = [companyId];
  let idx = 2;

  if (filters.start_date) { conditions.push(`t.date >= $${idx++}`); params.push(filters.start_date); }
  if (filters.end_date)   { conditions.push(`t.date <= $${idx++}`); params.push(filters.end_date); }
  if (filters.type)       { conditions.push(`t.type = $${idx++}`);  params.push(filters.type); }

  const res = await query(
    `SELECT t.date, t.type, t.description, t.amount, t.gst_rate, t.gst_amount,
            c.name AS category, t.is_recurring, t.recurrence_interval, t.notes
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY t.date DESC`,
    params
  );

  const tmpFile = path.join(os.tmpdir(), `transactions_${Date.now()}.csv`);
  const csvWriter = createObjectCsvWriter({
    path: tmpFile,
    header: [
      { id: 'date',                title: 'Date' },
      { id: 'type',                title: 'Type' },
      { id: 'description',         title: 'Description' },
      { id: 'category',            title: 'Category' },
      { id: 'amount',              title: 'Amount' },
      { id: 'gst_rate',            title: 'GST Rate (%)' },
      { id: 'gst_amount',          title: 'GST Amount' },
      { id: 'is_recurring',        title: 'Recurring' },
      { id: 'recurrence_interval', title: 'Interval' },
      { id: 'notes',               title: 'Notes' }
    ]
  });

  await csvWriter.writeRecords(res.rows);
  return tmpFile;
};

const exportInvoicesCSV = async (companyId, filters = {}) => {
  const conditions = ['company_id = $1'];
  const params = [companyId];
  let idx = 2;

  if (filters.status) { conditions.push(`status = $${idx++}`); params.push(filters.status); }

  const res = await query(
    `SELECT invoice_number, client_name, client_email, amount, gst_rate,
            gst_amount, total_amount, status, due_date, paid_date, notes, created_at
     FROM invoices WHERE ${conditions.join(' AND ')} ORDER BY due_date DESC`,
    params
  );

  const tmpFile = path.join(os.tmpdir(), `invoices_${Date.now()}.csv`);
  const csvWriter = createObjectCsvWriter({
    path: tmpFile,
    header: [
      { id: 'invoice_number', title: 'Invoice #' },
      { id: 'client_name',    title: 'Client' },
      { id: 'client_email',   title: 'Email' },
      { id: 'amount',         title: 'Base Amount' },
      { id: 'gst_rate',       title: 'GST Rate (%)' },
      { id: 'gst_amount',     title: 'GST Amount' },
      { id: 'total_amount',   title: 'Total Amount' },
      { id: 'status',         title: 'Status' },
      { id: 'due_date',       title: 'Due Date' },
      { id: 'paid_date',      title: 'Paid Date' },
      { id: 'notes',          title: 'Notes' }
    ]
  });

  await csvWriter.writeRecords(res.rows);
  return tmpFile;
};

module.exports = {
  getPLReport, getMonthlyPL, getGSTReport,
  exportTransactionsCSV, exportInvoicesCSV
};
