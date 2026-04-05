const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/transactionController');
const { authenticate } = require('../middleware/auth');
const { requireAccountant, requireViewer } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

const txValidation = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('date').isDate().withMessage('Valid date is required'),
  body('gst_rate').optional().isFloat({ min: 0, max: 100 }).withMessage('GST rate must be 0-100'),
  body('recurrence_interval')
    .optional()
    .isIn(['daily','weekly','monthly','yearly'])
    .withMessage('Invalid recurrence interval')
];

router.use(authenticate);

router.get('/',        requireViewer,     ctrl.getAll);
router.get('/balance', requireViewer,     ctrl.getBalance);
router.get('/:id',     requireViewer,     ctrl.getOne);
router.post('/',       requireAccountant, txValidation, validate, ctrl.create);
router.put('/:id',     requireAccountant, txValidation, validate, ctrl.update);
router.delete('/:id',  requireAccountant, ctrl.remove);

module.exports = router;
