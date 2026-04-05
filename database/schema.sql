-- ============================================================
-- Cash Flow Manager - PostgreSQL Schema
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- COMPANIES (Multi-tenant root entity)
-- ============================================================
CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  gst_number    VARCHAR(50),
  address       TEXT,
  phone         VARCHAR(20),
  email         VARCHAR(255),
  currency      VARCHAR(10) DEFAULT 'INR',
  fiscal_year_start DATE DEFAULT '2025-04-01',
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'viewer'
                  CHECK (role IN ('admin', 'accountant', 'viewer')),
  is_active     BOOLEAN DEFAULT true,
  last_login    TIMESTAMP,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW(),
  UNIQUE (email, company_id)
);

CREATE INDEX idx_users_company ON users(company_id);
CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID REFERENCES companies(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  type          VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense', 'both')),
  color         VARCHAR(7) DEFAULT '#6366f1',
  is_predefined BOOLEAN DEFAULT false,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_categories_company ON categories(company_id);

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE TABLE transactions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id           UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id              UUID REFERENCES users(id) ON DELETE SET NULL,
  type                 VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  amount               DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  gst_rate             DECIMAL(5,2) DEFAULT 0 CHECK (gst_rate >= 0),
  gst_amount           DECIMAL(15,2) DEFAULT 0,
  category_id          UUID REFERENCES categories(id) ON DELETE SET NULL,
  description          VARCHAR(500) NOT NULL,
  notes                TEXT,
  date                 DATE NOT NULL,
  is_recurring         BOOLEAN DEFAULT false,
  recurrence_interval  VARCHAR(20) CHECK (recurrence_interval IN ('daily','weekly','monthly','yearly')),
  parent_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
  next_due_date        DATE,
  created_at           TIMESTAMP DEFAULT NOW(),
  updated_at           TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_transactions_company ON transactions(company_id);
CREATE INDEX idx_transactions_date    ON transactions(date DESC);
CREATE INDEX idx_transactions_type    ON transactions(type);
CREATE INDEX idx_transactions_category ON transactions(category_id);

-- ============================================================
-- INVOICES
-- ============================================================
CREATE TABLE invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id     UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id        UUID REFERENCES users(id) ON DELETE SET NULL,
  invoice_number VARCHAR(50),
  client_name    VARCHAR(255) NOT NULL,
  client_email   VARCHAR(255),
  client_phone   VARCHAR(20),
  amount         DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  gst_rate       DECIMAL(5,2) DEFAULT 0 CHECK (gst_rate >= 0),
  gst_amount     DECIMAL(15,2) DEFAULT 0,
  total_amount   DECIMAL(15,2) NOT NULL,
  status         VARCHAR(20) NOT NULL DEFAULT 'unpaid'
                   CHECK (status IN ('paid','unpaid','overdue')),
  due_date       DATE NOT NULL,
  paid_date      DATE,
  notes          TEXT,
  created_at     TIMESTAMP DEFAULT NOW(),
  updated_at     TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_invoices_company ON invoices(company_id);
CREATE INDEX idx_invoices_status  ON invoices(status);
CREATE INDEX idx_invoices_due     ON invoices(due_date);

-- ============================================================
-- ALERTS / NOTIFICATIONS LOG
-- ============================================================
CREATE TABLE alerts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  type        VARCHAR(50) NOT NULL,
  title       VARCHAR(255) NOT NULL,
  message     TEXT,
  severity    VARCHAR(20) DEFAULT 'info' CHECK (severity IN ('info','warning','danger')),
  is_read     BOOLEAN DEFAULT false,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_alerts_company ON alerts(company_id);
CREATE INDEX idx_alerts_read    ON alerts(is_read);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated        BEFORE UPDATE ON users        FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_transactions_updated BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_invoices_updated     BEFORE UPDATE ON invoices     FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_companies_updated    BEFORE UPDATE ON companies    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- Auto-update overdue invoices
CREATE OR REPLACE FUNCTION mark_overdue_invoices()
RETURNS void AS $$
BEGIN
  UPDATE invoices
  SET status = 'overdue', updated_at = NOW()
  WHERE status = 'unpaid'
    AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- PREDEFINED CATEGORIES (seed data)
-- ============================================================
-- Run after creating a company with NULL company_id = global predefined

INSERT INTO categories (company_id, name, type, color, is_predefined) VALUES
  (NULL, 'Sales Revenue',       'income',  '#10b981', true),
  (NULL, 'Service Income',      'income',  '#06b6d4', true),
  (NULL, 'Interest Income',     'income',  '#8b5cf6', true),
  (NULL, 'Other Income',        'income',  '#f59e0b', true),
  (NULL, 'Salaries & Wages',    'expense', '#ef4444', true),
  (NULL, 'Rent',                'expense', '#f97316', true),
  (NULL, 'Utilities',           'expense', '#eab308', true),
  (NULL, 'Marketing',           'expense', '#ec4899', true),
  (NULL, 'Office Supplies',     'expense', '#14b8a6', true),
  (NULL, 'Travel & Transport',  'expense', '#6366f1', true),
  (NULL, 'Software & Tools',    'expense', '#8b5cf6', true),
  (NULL, 'Professional Fees',   'expense', '#f43f5e', true),
  (NULL, 'Insurance',           'expense', '#0ea5e9', true),
  (NULL, 'Taxes & Compliance',  'expense', '#84cc16', true),
  (NULL, 'Miscellaneous',       'both',    '#94a3b8', true);
