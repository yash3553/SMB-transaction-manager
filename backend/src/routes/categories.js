const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/categoryController');
const { authenticate } = require('../middleware/auth');
const { requireAccountant, requireViewer } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', requireViewer, ctrl.getAll);

router.post('/', requireAccountant,
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('type').isIn(['income','expense','both']).withMessage('Invalid type')
  ],
  validate,
  ctrl.create
);

router.put('/:id', requireAccountant,
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  validate,
  ctrl.update
);

router.delete('/:id', requireAccountant, ctrl.remove);

module.exports = router;
