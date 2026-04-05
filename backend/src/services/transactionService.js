const { query, getClient } = require('../config/database');

const getAll = async (companyId, filters = {}) => {
  const conditions = ['t.company_id = $1'];
  const params = [companyId];
  let idx = 2;

  if (filters.type) {
    conditions.push(`t.type = $${idx++}`);
    params.push(filters.type);
  }
  if (filters.category_id) {
    conditions.push(`t.category_id = $${idx++}`);
    params.push(filters.category_id);
  }
  if (filters.start_date) {
    conditions.push(`t.date >= $${idx++}`);
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    conditions.push(`t.date <= $${idx++}`);
    params.push(filters.end_date);
  }
  if (filters.search) {
    conditions.push(`t.description ILIKE $${idx++}`);
    params.push(`%${filters.search}%`);
  }

  const where = conditions.join(' AND ');
  const page  = Math.max(1, parseInt(filters.page) || 1);
  const limit = Math.min(100, parseInt(filters.limit) || 20);
  const offset = (page - 1) * limit;

  const dataQuery = `
    SELECT t.id, t.type, t.amount, t.gst_rate, t.gst_amount, t.description, t.notes,
           t.date, t.is_recurring, t.recurrence_interval, t.next_due_date, t.created_at,
           c.id AS category_id, c.name AS category_name, c.color AS category_color,
           u.name AS created_by
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN users u ON u.id = t.user_id
    WHERE ${where}
    ORDER BY t.date DESC, t.created_at DESC
    LIMIT $${idx++} OFFSET $${idx++}
  `;
  params.push(limit, offset);

  const countQuery = `SELECT COUNT(*) FROM transactions t WHERE ${where}`;
  const [dataRes, countRes] = await Promise.all([
    query(dataQuery, params),
    query(countQuery, params.slice(0, idx - 3))
  ]);

  return {
    transactions: dataRes.rows,
    pagination: {
      total: parseInt(countRes.rows[0].count),
      page,
      limit,
      pages: Math.ceil(parseInt(countRes.rows[0].count) / limit)
    }
  };
};

const getById = async (id, companyId) => {
  const res = await query(
    `SELECT t.*, c.name AS category_name, c.color AS category_color, u.name AS created_by
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN users u ON u.id = t.user_id
     WHERE t.id = $1 AND t.company_id = $2`,
    [id, companyId]
  );
  return res.rows[0] || null;
};

const create = async (companyId, userId, data) => {
  const {
    type, amount, gst_rate = 0, category_id, description, notes,
    date, is_recurring = false, recurrence_interval
  } = data;

  const gstAmount = parseFloat((amount * gst_rate / 100).toFixed(2));
  let nextDueDate = null;

  if (is_recurring && recurrence_interval) {
    nextDueDate = calculateNextDue(date, recurrence_interval);
  }

  const res = await query(
    `INSERT INTO transactions
       (company_id, user_id, type, amount, gst_rate, gst_amount, category_id,
        description, notes, date, is_recurring, recurrence_interval, next_due_date)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING *`,
    [companyId, userId, type, amount, gst_rate, gstAmount, category_id || null,
     description, notes || null, date, is_recurring, recurrence_interval || null, nextDueDate]
  );
  return res.rows[0];
};

const update = async (id, companyId, data) => {
  const {
    type, amount, gst_rate = 0, category_id, description, notes,
    date, is_recurring, recurrence_interval
  } = data;

  const gstAmount = parseFloat((amount * gst_rate / 100).toFixed(2));
  let nextDueDate = null;
  if (is_recurring && recurrence_interval) {
    nextDueDate = calculateNextDue(date, recurrence_interval);
  }

  const res = await query(
    `UPDATE transactions
     SET type=$1, amount=$2, gst_rate=$3, gst_amount=$4, category_id=$5,
         description=$6, notes=$7, date=$8, is_recurring=$9,
         recurrence_interval=$10, next_due_date=$11, updated_at=NOW()
     WHERE id=$12 AND company_id=$13
     RETURNING *`,
    [type, amount, gst_rate, gstAmount, category_id || null,
     description, notes || null, date, is_recurring, recurrence_interval || null,
     nextDueDate, id, companyId]
  );
  return res.rows[0] || null;
};

const remove = async (id, companyId) => {
  const res = await query(
    'DELETE FROM transactions WHERE id=$1 AND company_id=$2 RETURNING id',
    [id, companyId]
  );
  return res.rows[0] || null;
};

const getBalance = async (companyId) => {
  const res = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses
     FROM transactions WHERE company_id=$1`,
    [companyId]
  );
  const { total_income, total_expenses } = res.rows[0];
  return {
    total_income: parseFloat(total_income),
    total_expenses: parseFloat(total_expenses),
    net_balance: parseFloat(total_income) - parseFloat(total_expenses)
  };
};

const getMonthlyData = async (companyId, year) => {
  const res = await query(
    `SELECT
       EXTRACT(MONTH FROM date)::int AS month,
       EXTRACT(YEAR FROM date)::int AS year,
       COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses
     FROM transactions
     WHERE company_id=$1 AND EXTRACT(YEAR FROM date)=$2
     GROUP BY year, month
     ORDER BY month`,
    [companyId, year]
  );
  return res.rows;
};

const calculateNextDue = (date, interval) => {
  const d = new Date(date);
  switch (interval) {
    case 'daily':   d.setDate(d.getDate() + 1); break;
    case 'weekly':  d.setDate(d.getDate() + 7); break;
    case 'monthly': d.setMonth(d.getMonth() + 1); break;
    case 'yearly':  d.setFullYear(d.getFullYear() + 1); break;
  }
  return d.toISOString().split('T')[0];
};

module.exports = { getAll, getById, create, update, remove, getBalance, getMonthlyData };
