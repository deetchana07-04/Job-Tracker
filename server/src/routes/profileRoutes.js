const router = require('express').Router();
const profile = require('../controllers/profileController');
const { asyncHandler: h } = require('../middleware/errorHandler');

router.get('/', h(profile.get));
router.put('/', h(profile.update));
router.put('/password', h(profile.changePassword));
router.put('/notifications', h(profile.preferences));

module.exports = router;
