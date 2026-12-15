const router = require('express').Router();
const c = require('../controllers/jobController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');

router.get('/stats', h(c.getStats)); // keep before '/:id'
router.route('/').get(h(c.getJobs)).post(h(c.createJob));
router.route('/:id').put(validateId, h(c.updateJob)).delete(validateId, h(c.deleteJob));

module.exports = router;
