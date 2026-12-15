const router = require('express').Router();
const admin = require('../controllers/adminController');
const companies = require('../controllers/companyController');
const categories = require('../controllers/categoryController');
const profile = require('../controllers/profileController');
const { asyncHandler: h, validateId } = require('../middleware/errorHandler');

router.get('/dashboard', h(admin.dashboard));
router.get('/users', h(admin.listUsers));
router.get('/users/:id', validateId, h(admin.getUser));
router.patch('/users/:id/status', validateId, h(admin.updateUserStatus));
router.delete('/users/:id', validateId, h(admin.deleteUser));
router.get('/applications', h(admin.listApplications));
router.get('/analytics', h(admin.analytics));
router.get('/settings', h(admin.getSettings));
router.put('/settings', h(admin.updateSettings));
router.put('/settings/password', h(profile.changePassword));
router.route('/companies')
  .get(h(companies.list))
  .post(h(companies.create));
router.route('/companies/:id')
  .put(validateId, h(companies.update))
  .delete(validateId, h(companies.remove));

router.route('/categories')
  .get(h(categories.list))
  .post(h(categories.create));
router.route('/categories/:id')
  .put(validateId, h(categories.update))
  .delete(validateId, h(categories.remove));

module.exports = router;
