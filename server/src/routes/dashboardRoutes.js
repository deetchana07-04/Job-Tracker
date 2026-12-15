const router = require('express').Router();
const dashboard = require('../controllers/dashboardController');
const analytics = require('../controllers/analyticsController');
const { asyncHandler: h } = require('../middleware/errorHandler');

router.get('/', h(dashboard.getDashboard));
router.get('/analytics', h(analytics.getAnalytics));

module.exports = router;
