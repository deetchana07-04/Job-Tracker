const router = require('express').Router();
const multer = require('multer');
const c = require('../controllers/resumeController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const isPdf = file.mimetype === 'application/pdf' && /\.pdf$/i.test(file.originalname);
    callback(null, isPdf);
  },
});

router.route('/').get(h(c.list)).post((req, res, next) => {
  upload.single('resume')(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'Resume must be 10 MB or smaller' });
      }
      return next(error);
    }
    next();
  });
}, h(c.upload));
router.get('/:id/download', validateId, h(c.download));
router.put('/:id/preferred', validateId, h(c.prefer));
router.delete('/:id', validateId, h(c.remove));

module.exports = router;
