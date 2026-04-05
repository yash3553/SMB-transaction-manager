const { query } = require('../config/database');

const generateInvoiceNumber = async (companyId) => {
  const res = await query(
    'SELECT COUNT(*)+1 AS num FROM invoices WHERE company_id=$1',
    [companyId]
  );
  const num = String(res.rows[0].num).padStart(4, '0');
  return `INV-${new Date().getFullYear()}-${num}`;
};

const getAll = async (companyId, filters = {}) => {
  // Auto-mark overdue first
  await query(
    `UPDATE invoices SET status='overdue', updated_at=NOW()
     WHERE company_id=$1 AND status='unpaid' AND due_date < CURRENT_DATE`,
    [companyId]
  );

  const conditions = ['company_id = $1'];
  const params = [companyId];
  let idx = 2;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    params.push(filters.status);
  }
  if (filters.client_name) {
    conditions.push(`client_name ILIKE $${idx++}`);
    params.push(`%${filters.client_name}%`);
  }
  if (filters.start_date) {
    conditions.push(`due_date >= $${idx++}`);
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    conditions.push(`due_date <= $${idx++}`);
    params.push(filters.end_date);
  }

  const where = conditions.join(' AND ');
  const page  = Math.max(1, parseInt(filters.page) || 1);
  const limit = Math.min(100, parseInt(filters.limit) || 20);
  const offset = (page - 1) * limit;

  const [dataRes, countRes] = await Promise.all([
    query(
      `SELECT * FROM invoices WHERE ${where}
       ORDER BY due_date DESC, created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    ),
    query(`SELECT COUNT(*) FROM invoices WHERE ${where}`, params)
  ]);

  return {
    invoices: dataRes.rows,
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
    'SELECT * FROM invoices WHERE id=$1 AND company_id=$2',
    [id, companyId]
  );
  return res.rows[0] || null;
};

const create = async (companyId, userId, data) => {
  const {
    client_name, client_email, client_phone, amount,
    gst_rate = 0, due_date, notes
  } = data;

  const gstAmount   = parseFloat((amount * gst_rate / 100).toFixed(2));
  const totalAmount = parseFloat((parseFloat(amount) + gstAmount).toFixed(2));
  const invoiceNumber = await generateInvoiceNumber(companyId);

  // Determine initial status
  const status = new Date(due_date) < new Date() ? 'overdue' : 'unpaid';

  const res = await query(
    `INSERT INTO invoices
       (company_id, user_id, invoice_number, client_name, client_email, client_phone,
        amount, gst_rate, gst_amount, total_amount, status, due_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING *`,
    [companyId, userId, invoiceNumber, client_name, client_email || null, client_phone || null,
     amount, gst_rate, gstAmount, totalAmount, status, due_date, notes || null]
  );
  return res.rows[0];
};

const update = async (id, companyId, data) => {
  const {
    client_name, client_email, client_phone, amount,
    gst_rate = 0, due_date, notes, status
  } = data;

  const gstAmount   = parseFloat((amount * gst_rate / 100).toFixed(2));
  const totalAmount = parseFloat((parseFloat(amount) + gstAmount).toFixed(2));

  const res = await query(
    `UPDATE invoices
     SET client_name=$1, client_email=$2, client_phone=$3, amount=$4,
         gst_rate=$5, gst_amount=$6, total_amount=$7, due_date=$8,
         notes=$9, status=$10, updated_at=NOW()
     WHERE id=$11 AND company_id=$12
     RETURNING *`,
    [client_name, client_email || null, client_phone || null, amount,
     gst_rate, gstAmount, totalAmount, due_date, notes || null,
     status, id, companyId]
  );
  return res.rows[0] || null;
};

const markPaid = async (id, companyId) => {
  const res = await query(
    `UPDATE invoices SET status='paid', paid_date=CURRENT_DATE, updated_at=NOW()
     WHERE id=$1 AND company_id=$2 RETURNING *`,
    [id, companyId]
  );
  return res.rows[0] || null;
};

const markUnpaid = async (id, companyId) => {
  const res = await query(
    `UPDATE invoices SET status='unpaid', paid_date=NULL, updated_at=NOW()
     WHERE id=$1 AND company_id=$2 RETURNING *`,
    [id, companyId]
  );
  return res.rows[0] || null;
};

const remove = async (id, companyId) => {
  const res = await query(
    'DELETE FROM invoices WHERE id=$1 AND company_id=$2 RETURNING id',
    [id, companyId]
  );
  return res.rows[0] || null;
};

const getStats = async (companyId) => {
  const res = await query(
    `SELECT
       COUNT(*) FILTER (WHERE status='paid') AS paid_count,
       COUNT(*) FILTER (WHERE status='unpaid') AS unpaid_count,
       COUNT(*) FILTER (WHERE status='overdue') AS overdue_count,
       COALESCE(SUM(total_amount) FILTER (WHERE status='paid'), 0) AS paid_amount,
       COALESCE(SUM(total_amount) FILTER (WHERE status='unpaid'), 0) AS unpaid_amount,
       COALESCE(SUM(total_amount) FILTER (WHERE status='overdue'), 0) AS overdue_amount
     FROM invoices WHERE company_id=$1`,
    [companyId]
  );
  return res.rows[0];
};

module.exports = { getAll, getById, create, update, markPaid, markUnpaid, remove, getStats };
