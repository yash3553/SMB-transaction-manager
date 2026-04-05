const reportService = require('../services/reportService');
const path = require('path');
const fs   = require('fs');

const getPL = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required' });
    }
    const report = await reportService.getPLReport(req.user.company_id, start_date, end_date);
    res.json({ success: true, data: report });
  } catch (err) { next(err); }
};

const getMonthlyPL = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const report = await reportService.getMonthlyPL(req.user.company_id, year);
    res.json({ success: true, data: report });
  } catch (err) { next(err); }
};

const getGST = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required' });
    }
    const report = await reportService.getGSTReport(req.user.company_id, start_date, end_date);
    res.json({ success: true, data: report });
  } catch (err) { next(err); }
};

const exportTransactionsCSV = async (req, res, next) => {
  try {
    const filePath = await reportService.exportTransactionsCSV(req.user.company_id, req.query);
    res.download(filePath, 'transactions.csv', (err) => {
      fs.unlink(filePath, () => {});
      if (err) next(err);
    });
  } catch (err) { next(err); }
};

const exportInvoicesCSV = async (req, res, next) => {
  try {
    const filePath = await reportService.exportInvoicesCSV(req.user.company_id, req.query);
    res.download(filePath, 'invoices.csv', (err) => {
      fs.unlink(filePath, () => {});
      if (err) next(err);
    });
  } catch (err) { next(err); }
};

module.exports = { getPL, getMonthlyPL, getGST, exportTransactionsCSV, exportInvoicesCSV };
