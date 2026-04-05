const { query } = require('../config/database');

/**
 * Basic cash flow forecast:
 * 1. Get current net balance
 * 2. Calculate average daily expenses over last 30 days
 * 3. Predict how many days cash will last
 * 4. Add expected income from unpaid invoices
 */
const getForecast = async (companyId) => {
  const [balanceRes, expenseRes, incomeRes, invoiceRes] = await Promise.all([
    // Current net balance
    query(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END), 0) AS balance
       FROM transactions WHERE company_id=$1`,
      [companyId]
    ),
    // Last 30-day daily average expense
    query(
      `SELECT COALESCE(SUM(amount), 0) AS total_expense, COUNT(DISTINCT date) AS days
       FROM transactions
       WHERE company_id=$1 AND type='expense'
         AND date >= CURRENT_DATE - INTERVAL '30 days'`,
      [companyId]
    ),
    // Last 30-day daily average income
    query(
      `SELECT COALESCE(SUM(amount), 0) AS total_income
       FROM transactions
       WHERE company_id=$1 AND type='income'
         AND date >= CURRENT_DATE - INTERVAL '30 days'`,
      [companyId]
    ),
    // Upcoming receivables (unpaid/overdue invoices)
    query(
      `SELECT COALESCE(SUM(total_amount), 0) AS receivables
       FROM invoices WHERE company_id=$1 AND status IN ('unpaid','overdue')`,
      [companyId]
    )
  ]);

  const currentBalance  = parseFloat(balanceRes.rows[0].balance);
  const totalExpense30  = parseFloat(expenseRes.rows[0].total_expense);
  const activeDays      = parseInt(expenseRes.rows[0].days) || 1;
  const avgDailyExpense = totalExpense30 / 30;
  const avgDailyIncome  = parseFloat(incomeRes.rows[0].total_income) / 30;
  const receivables     = parseFloat(invoiceRes.rows[0].receivables);

  const netDailyBurn = avgDailyExpense - avgDailyIncome;
  let daysRemaining  = null;
  let runway         = 'stable';

  if (netDailyBurn > 0 && currentBalance > 0) {
    daysRemaining = Math.floor(currentBalance / netDailyBurn);
  } else if (netDailyBurn <= 0) {
    runway = 'growing';
  }

  // Monthly projections (next 6 months)
  const projections = [];
  let projectedBalance = currentBalance;
  for (let i = 1; i <= 6; i++) {
    projectedBalance += (avgDailyIncome - avgDailyExpense) * 30;
    const d = new Date();
    d.setMonth(d.getMonth() + i);
    projections.push({
      month: d.toLocaleString('default', { month: 'short', year: 'numeric' }),
      projected_balance: Math.round(projectedBalance * 100) / 100,
      projected_income: Math.round(avgDailyIncome * 30 * 100) / 100,
      projected_expense: Math.round(avgDailyExpense * 30 * 100) / 100
    });
  }

  const thresholdDays = parseInt(process.env.LOW_CASH_THRESHOLD_DAYS) || 30;
  const isLowCash = daysRemaining !== null && daysRemaining < thresholdDays;

  return {
    current_balance:    currentBalance,
    avg_daily_income:   Math.round(avgDailyIncome * 100) / 100,
    avg_daily_expense:  Math.round(avgDailyExpense * 100) / 100,
    net_daily_burn:     Math.round(netDailyBurn * 100) / 100,
    days_remaining:     daysRemaining,
    runway,
    receivables,
    effective_balance:  Math.round((currentBalance + receivables) * 100) / 100,
    is_low_cash:        isLowCash,
    projections
  };
};

module.exports = { getForecast };
