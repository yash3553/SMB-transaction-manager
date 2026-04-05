const bcrypt   = require('bcryptjs');
const { query } = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, name, email, role, is_active, last_login, created_at
       FROM users WHERE company_id=$1 ORDER BY created_at DESC`,
      [req.user.company_id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    const passwordHash = await bcrypt.hash(password, rounds);

    const result = await query(
      `INSERT INTO users (company_id, name, email, password_hash, role)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, name, email, role, is_active, created_at`,
      [req.user.company_id, name, email, passwordHash, role || 'viewer']
    );
    res.status(201).json({ success: true, message: 'User created', data: result.rows[0] });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { name, email, role, is_active } = req.body;

    // Prevent admin from demoting themselves
    if (req.params.id === req.user.id && role && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot change your own admin role' });
    }

    const result = await query(
      `UPDATE users SET name=$1, email=$2, role=$3, is_active=$4, updated_at=NOW()
       WHERE id=$5 AND company_id=$6
       RETURNING id, name, email, role, is_active`,
      [name, email, role, is_active, req.params.id, req.user.company_id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, message: 'User updated', data: result.rows[0] });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }
    const result = await query(
      `DELETE FROM users WHERE id=$1 AND company_id=$2 RETURNING id`,
      [req.params.id, req.user.company_id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, create, update, remove };
