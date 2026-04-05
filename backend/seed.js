require('dotenv').config();
const bcrypt  = require('bcryptjs');
const { pool } = require('./src/config/database');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding database...');
    await client.query('BEGIN');

    // Company
    const companyRes = await client.query(
      `INSERT INTO companies (name, gst_number, email, phone, currency)
       VALUES ('Acme Pvt Ltd', '27AABCU9603R1ZX', 'accounts@acme.com', '+91-9876543210', 'INR')
       ON CONFLICT DO NOTHING RETURNING id`
    );

    let companyId;
    if (companyRes.rows.length) {
      companyId = companyRes.rows[0].id;
    } else {
      const res = await client.query(`SELECT id FROM companies WHERE name='Acme Pvt Ltd'`);
      companyId = res.rows[0].id;
    }

    console.log('✅ Company:', companyId);

    // Admin user
    const passwordHash = await bcrypt.hash('Admin@1234', 12);
    const userRes = await client.query(
      `INSERT INTO users (company_id, name, email, password_hash, role)
       VALUES ($1, 'Admin User', 'admin@acme.com', $2, 'admin')
       ON CONFLICT (email, company_id) DO UPDATE SET password_hash=$2
       RETURNING id`,
      [companyId, passwordHash]
    );
    const adminId = userRes.rows[0].id;

    // Accountant user
    const accHash = await bcrypt.hash('Acc@1234', 12);
    await client.query(
      `INSERT INTO users (company_id, name, email, password_hash, role)
       VALUES ($1, 'Jane Accountant', 'accountant@acme.com', $2, 'accountant')
       ON CONFLICT (email, company_id) DO NOTHING`,
      [companyId, accHash]
    );

    // Viewer user
    const viewHash = await bcrypt.hash('View@1234', 12);
    await client.query(
      `INSERT INTO users (company_id, name, email, password_hash, role)
       VALUES ($1, 'Bob Viewer', 'viewer@acme.com', $2, 'viewer')
       ON CONFLICT (email, company_id) DO NOTHING`,
      [companyId, viewHash]
    );

    console.log('✅ Users created');

    // Get category IDs
    const catRes = await client.query(
      `SELECT id, name FROM categories WHERE company_id IS NULL AND is_predefined = true`
    );
    const cats = {};
    catRes.rows.forEach(r => { cats[r.name] = r.id; });

    // Generate 12 months of transactions
    const now = new Date();
    for (let m = 11; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;

      // Income transactions
      const incomeEntries = [
        { desc: 'Product Sales - Web Store', amount: 280000 + Math.random() * 50000, cat: 'Sales Revenue', gst: 18 },
        { desc: 'Consulting Services', amount: 75000 + Math.random() * 25000, cat: 'Service Income', gst: 18 },
        { desc: 'Software License Fee', amount: 40000 + Math.random() * 10000, cat: 'Service Income', gst: 18 },
        { desc: 'Bank Interest', amount: 3000 + Math.random() * 1000, cat: 'Interest Income', gst: 0 },
      ];

      for (const e of incomeEntries) {
        const day = Math.floor(Math.random() * 25) + 1;
        const date = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const amt = Math.round(e.amount);
        const gstAmt = Math.round(amt * e.gst / 100);
        await client.query(
          `INSERT INTO transactions (company_id, user_id, type, amount, gst_rate, gst_amount, category_id, description, date)
           VALUES ($1,$2,'income',$3,$4,$5,$6,$7,$8)`,
          [companyId, adminId, amt, e.gst, gstAmt, cats[e.cat], e.desc, date]
        );
      }

      // Expense transactions
      const expenseEntries = [
        { desc: 'Office Rent - MG Road', amount: 85000, cat: 'Rent', gst: 18, recurring: true, interval: 'monthly' },
        { desc: 'Employee Salaries', amount: 180000 + Math.random() * 20000, cat: 'Salaries & Wages', gst: 0 },
        { desc: 'Electricity Bill', amount: 8000 + Math.random() * 3000, cat: 'Utilities', gst: 18 },
        { desc: 'Internet & Phone', amount: 5000, cat: 'Utilities', gst: 18 },
        { desc: 'Google Ads', amount: 25000 + Math.random() * 10000, cat: 'Marketing', gst: 18 },
        { desc: 'AWS Cloud Services', amount: 12000 + Math.random() * 3000, cat: 'Software & Tools', gst: 18 },
        { desc: 'Office Supplies', amount: 3000 + Math.random() * 2000, cat: 'Office Supplies', gst: 18 },
        { desc: 'CA Professional Fees', amount: 15000, cat: 'Professional Fees', gst: 18 },
      ];

      for (const e of expenseEntries) {
        const day = Math.floor(Math.random() * 25) + 1;
        const date = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const amt = Math.round(e.amount);
        const gstAmt = Math.round(amt * (e.gst || 0) / 100);
        await client.query(
          `INSERT INTO transactions (company_id, user_id, type, amount, gst_rate, gst_amount, category_id, description, date, is_recurring, recurrence_interval)
           VALUES ($1,$2,'expense',$3,$4,$5,$6,$7,$8,$9,$10)`,
          [companyId, adminId, amt, e.gst || 0, gstAmt, cats[e.cat], e.desc, date, e.recurring || false, e.interval || null]
        );
      }
    }

    console.log('✅ Transactions seeded (12 months)');

    // Invoices
    const invoices = [
      { client: 'TechCorp Solutions', email: 'ap@techcorp.com', amount: 125000, gst: 18, days: -45, status: 'paid' },
      { client: 'Retail Chain Ltd', email: 'finance@retailchain.com', amount: 89000, gst: 18, days: -30, status: 'paid' },
      { client: 'StartupXYZ', email: 'ceo@startupxyz.com', amount: 45000, gst: 18, days: -10, status: 'overdue' },
      { client: 'Govt. Corporation', email: 'accounts@govtcorp.in', amount: 230000, gst: 0, days: -5, status: 'overdue' },
      { client: 'Alpha Enterprises', email: 'billing@alpha.com', amount: 67000, gst: 18, days: 15, status: 'unpaid' },
      { client: 'Beta Industries', email: 'ap@beta.com', amount: 95000, gst: 18, days: 30, status: 'unpaid' },
      { client: 'Gamma Corp', email: 'gm@gamma.com', amount: 42000, gst: 12, days: 20, status: 'unpaid' },
    ];

    for (const [i, inv] of invoices.entries()) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + inv.days);
      const dueDateStr = dueDate.toISOString().split('T')[0];
      const gstAmt = Math.round(inv.amount * inv.gst / 100);
      const total  = inv.amount + gstAmt;
      const num = String(i + 1).padStart(4, '0');
      const paidDate = inv.status === 'paid' ? dueDateStr : null;

      await client.query(
        `INSERT INTO invoices (company_id, user_id, invoice_number, client_name, client_email, amount, gst_rate, gst_amount, total_amount, status, due_date, paid_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [companyId, adminId, `INV-2025-${num}`, inv.client, inv.email, inv.amount, inv.gst, gstAmt, total, inv.status, dueDateStr, paidDate]
      );
    }

    console.log('✅ Invoices seeded');

    await client.query('COMMIT');
    console.log('\n🎉 Seed complete!\n');
    console.log('Test credentials:');
    console.log('  Admin:       admin@acme.com       / Admin@1234');
    console.log('  Accountant:  accountant@acme.com  / Acc@1234');
    console.log('  Viewer:      viewer@acme.com      / View@1234');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
