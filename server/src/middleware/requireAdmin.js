const User = require('../models/User');
const { asyncHandler } = require('./errorHandler');

module.exports = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.auth.userId).select('role');
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access required' });
  }
  next();
});
