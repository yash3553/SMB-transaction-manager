const invoiceService = require('../services/invoiceService');

const getAll = async (req, res, next) => {
  try {
    const result = await invoiceService.getAll(req.user.company_id, req.query);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const invoice = await invoiceService.getById(req.params.id, req.user.company_id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, data: invoice });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const invoice = await invoiceService.create(req.user.company_id, req.user.id, req.body);
    res.status(201).json({ success: true, message: 'Invoice created', data: invoice });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const invoice = await invoiceService.update(req.params.id, req.user.company_id, req.body);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice updated', data: invoice });
  } catch (err) { next(err); }
};

const markPaid = async (req, res, next) => {
  try {
    const invoice = await invoiceService.markPaid(req.params.id, req.user.company_id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice marked as paid', data: invoice });
  } catch (err) { next(err); }
};

const markUnpaid = async (req, res, next) => {
  try {
    const invoice = await invoiceService.markUnpaid(req.params.id, req.user.company_id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice marked as unpaid', data: invoice });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const invoice = await invoiceService.remove(req.params.id, req.user.company_id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice deleted' });
  } catch (err) { next(err); }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await invoiceService.getStats(req.user.company_id);
    res.json({ success: true, data: stats });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, markPaid, markUnpaid, remove, getStats };
