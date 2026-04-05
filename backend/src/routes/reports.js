const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { requireViewer } = require('../middleware/rbac');

router.use(authenticate, requireViewer);

router.get('/pl',                   ctrl.getPL);
router.get('/pl/monthly',           ctrl.getMonthlyPL);
router.get('/gst',                  ctrl.getGST);
router.get('/export/transactions',  ctrl.exportTransactionsCSV);
router.get('/export/invoices',      ctrl.exportInvoicesCSV);

module.exports = router;
