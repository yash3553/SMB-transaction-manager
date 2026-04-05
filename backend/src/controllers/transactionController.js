const txService = require('../services/transactionService');

const getAll = async (req, res, next) => {
  try {
    const result = await txService.getAll(req.user.company_id, req.query);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const tx = await txService.getById(req.params.id, req.user.company_id);
    if (!tx) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: tx });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const tx = await txService.create(req.user.company_id, req.user.id, req.body);
    res.status(201).json({ success: true, message: 'Transaction created', data: tx });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const tx = await txService.update(req.params.id, req.user.company_id, req.body);
    if (!tx) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, message: 'Transaction updated', data: tx });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const tx = await txService.remove(req.params.id, req.user.company_id);
    if (!tx) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) { next(err); }
};

const getBalance = async (req, res, next) => {
  try {
    const balance = await txService.getBalance(req.user.company_id);
    res.json({ success: true, data: balance });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove, getBalance };
