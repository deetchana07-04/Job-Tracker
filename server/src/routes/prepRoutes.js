const router = require('express').Router();
const c = require('../controllers/prepController');
const { asyncHandler: h } = require('../middleware/errorHandler');

router.get('/questions', h(c.list));
router.get('/saved', h(c.saved));
router.post('/saved', h(c.save));
router.delete('/saved/:questionId', h(c.remove));

module.exports = router;
