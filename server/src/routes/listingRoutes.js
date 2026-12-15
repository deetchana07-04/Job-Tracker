const router = require('express').Router();
const c = require('../controllers/listingController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');
const requireAdmin = require('../middleware/requireAdmin');

router.get('/admin', requireAdmin, h(c.adminList));
router.get('/', h(c.search));
router.post('/', requireAdmin, h(c.create));
router.post('/:id/apply', validateId, h(c.apply));
router.get('/:id', validateId, h(c.getById));
router.put('/:id', requireAdmin, validateId, h(c.update));
router.delete('/:id/permanent', requireAdmin, validateId, h(c.permanentRemove));
router.delete('/:id', requireAdmin, validateId, h(c.remove));

module.exports = router;
