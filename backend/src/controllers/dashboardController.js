const txService       = require('../services/transactionService');
const invoiceService  = require('../services/invoiceService');
const forecastService = require('../services/forecastService');
const alertService    = require('../services/alertService');
const { query }       = require('../config/database');

const getOverview = async (req, res, next) => {
  try {
    const companyId = req.user.company_id;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const [balance, invoiceStats, monthlyData, recentTx] = await Promise.all([
      txService.getBalance(companyId),
      invoiceService.getStats(companyId),
      txService.getMonthlyData(companyId, year),
      query(
        `SELECT t.id, t.type, t.amount, t.description, t.date,
                c.name AS category_name, c.color AS category_color
         FROM transactions t
         LEFT JOIN categories c ON c.id = t.category_id
         WHERE t.company_id=$1
         ORDER BY t.date DESC, t.created_at DESC LIMIT 5`,
        [companyId]
      )
    ]);

    res.json({
      success: true,
      data: {
        balance,
        invoice_stats: invoiceStats,
        monthly_data: monthlyData,
        recent_transactions: recentTx.rows
      }
    });
  } catch (err) { next(err); }
};

const getForecast = async (req, res, next) => {
  try {
    const forecast = await forecastService.getForecast(req.user.company_id);
    res.json({ success: true, data: forecast });
  } catch (err) { next(err); }
};

const getAlerts = async (req, res, next) => {
  try {
    const alerts = await alertService.getAlerts(req.user.company_id);
    res.json({ success: true, data: alerts });
  } catch (err) { next(err); }
};

module.exports = { getOverview, getForecast, getAlerts };
