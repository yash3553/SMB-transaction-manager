const router = require('express').Router();
const ctrl = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { requireViewer } = require('../middleware/rbac');

router.use(authenticate, requireViewer);

router.get('/overview', ctrl.getOverview);
router.get('/forecast', ctrl.getForecast);
router.get('/alerts',   ctrl.getAlerts);

module.exports = router;
