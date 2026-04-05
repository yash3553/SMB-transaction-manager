const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query, getClient } = require('../config/database');

const generateToken = (userId, companyId, role) => {
  return jwt.sign(
    { userId, companyId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const register = async ({ name, email, password, companyName, gstNumber }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Check if email already exists globally
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      const err = new Error('Email already registered');
      err.status = 409;
      throw err;
    }

    // Create company
    const companyResult = await client.query(
      'INSERT INTO companies (name, gst_number) VALUES ($1, $2) RETURNING id',
      [companyName, gstNumber || null]
    );
    const companyId = companyResult.rows[0].id;

    // Hash password
    const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    const passwordHash = await bcrypt.hash(password, rounds);

    // Create admin user
    const userResult = await client.query(
      `INSERT INTO users (company_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin') RETURNING id, name, email, role`,
      [companyId, name, email, passwordHash]
    );
    const user = userResult.rows[0];

    await client.query('COMMIT');

    const token = generateToken(user.id, companyId, user.role);
    return { user: { ...user, company_id: companyId, company_name: companyName }, token };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const login = async ({ email, password }) => {
  const result = await query(
    `SELECT u.id, u.company_id, u.name, u.email, u.password_hash, u.role, u.is_active,
            c.name AS company_name
     FROM users u
     JOIN companies c ON c.id = u.company_id
     WHERE u.email = $1`,
    [email]
  );

  const user = result.rows[0];
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  if (!user.is_active) {
    const err = new Error('Account is inactive. Contact your administrator.');
    err.status = 403;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  // Update last login
  await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

  const token = generateToken(user.id, user.company_id, user.role);
  delete user.password_hash;
  return { user, token };
};

const getUserProfile = async (userId) => {
  const result = await query(
    `SELECT u.id, u.company_id, u.name, u.email, u.role, u.last_login, u.created_at,
            c.name AS company_name, c.gst_number, c.currency
     FROM users u
     JOIN companies c ON c.id = u.company_id
     WHERE u.id = $1`,
    [userId]
  );
  return result.rows[0] || null;
};

const updateProfile = async (userId, companyId, { name, email }) => {
  const result = await query(
    `UPDATE users SET name = $1, email = $2, updated_at = NOW()
     WHERE id = $3 AND company_id = $4
     RETURNING id, name, email, role`,
    [name, email, userId, companyId]
  );
  return result.rows[0];
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const res = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (!res.rows.length) throw new Error('User not found');

  const valid = await bcrypt.compare(currentPassword, res.rows[0].password_hash);
  if (!valid) {
    const err = new Error('Current password is incorrect');
    err.status = 400;
    throw err;
  }

  const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  const newHash = await bcrypt.hash(newPassword, rounds);
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, userId]);
};

module.exports = { register, login, getUserProfile, updateProfile, changePassword };
