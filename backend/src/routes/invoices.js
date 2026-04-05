const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/invoiceController');
const { authenticate } = require('../middleware/auth');
const { requireAccountant, requireViewer } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

const invoiceValidation = [
  body('client_name').trim().notEmpty().withMessage('Client name is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
  body('due_date').isDate().withMessage('Valid due date is required'),
  body('gst_rate').optional().isFloat({ min: 0, max: 100 }).withMessage('GST rate must be 0-100'),
  body('client_email').optional().isEmail().normalizeEmail()
];

router.use(authenticate);

router.get('/',          requireViewer,     ctrl.getAll);
router.get('/stats',     requireViewer,     ctrl.getStats);
router.get('/:id',       requireViewer,     ctrl.getOne);
router.post('/',         requireAccountant, invoiceValidation, validate, ctrl.create);
router.put('/:id',       requireAccountant, invoiceValidation, validate, ctrl.update);
router.patch('/:id/pay', requireAccountant, ctrl.markPaid);
router.patch('/:id/unpay', requireAccountant, ctrl.markUnpaid);
router.delete('/:id',   requireAccountant, ctrl.remove);

module.exports = router;
