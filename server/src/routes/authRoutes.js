const router = require('express').Router();
const c = require('../controllers/authController');
const { asyncHandler: h } = require('../middleware/errorHandler');
const requireAuth = require('../middleware/requireAuth');

router.post('/register', h(c.register));
router.post('/login', h(c.login));
router.get('/admin/signup-availability', h(c.adminSignupAvailability));
router.post('/admin/register', h(c.registerAdmin));
router.post('/admin/login', h(c.adminLogin));
router.post('/logout', c.logout);
router.get('/me', requireAuth, h(c.me));

module.exports = router;
