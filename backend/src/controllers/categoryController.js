const { query } = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const companyId = req.user.company_id;
    const typeFilter = req.query.type;

    let sql = `
      SELECT id, name, type, color, is_predefined, created_at
      FROM categories
      WHERE (company_id = $1 OR is_predefined = true)
    `;
    const params = [companyId];

    if (typeFilter) {
      sql += ` AND (type = $2 OR type = 'both')`;
      params.push(typeFilter);
    }
    sql += ' ORDER BY is_predefined DESC, name ASC';

    const res2 = await query(sql, params);
    res.json({ success: true, data: res2.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, type, color } = req.body;
    const result = await query(
      `INSERT INTO categories (company_id, name, type, color, is_predefined)
       VALUES ($1, $2, $3, $4, false) RETURNING *`,
      [req.user.company_id, name, type, color || '#6366f1']
    );
    res.status(201).json({ success: true, message: 'Category created', data: result.rows[0] });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { name, color } = req.body;
    const result = await query(
      `UPDATE categories SET name=$1, color=$2
       WHERE id=$3 AND company_id=$4 AND is_predefined=false
       RETURNING *`,
      [name, color || '#6366f1', req.params.id, req.user.company_id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Category not found or cannot be modified' });
    }
    res.json({ success: true, message: 'Category updated', data: result.rows[0] });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const result = await query(
      `DELETE FROM categories WHERE id=$1 AND company_id=$2 AND is_predefined=false RETURNING id`,
      [req.params.id, req.user.company_id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Category not found or cannot be deleted' });
    }
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, create, update, remove };
