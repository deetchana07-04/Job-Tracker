const router = require('express').Router();
const c = require('../controllers/savedJobController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');

router.get('/', h(c.list));
router.post('/', h(c.save));
router.post('/:id/apply', validateId, h(c.apply));
router.delete('/:id', validateId, h(c.remove));

module.exports = router;
