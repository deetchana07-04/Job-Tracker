const router = require('express').Router();
const c = require('../controllers/interviewController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');

router.route('/').get(h(c.list)).post(h(c.create));
router.route('/:id').put(validateId, h(c.update)).delete(validateId, h(c.remove));

module.exports = router;
