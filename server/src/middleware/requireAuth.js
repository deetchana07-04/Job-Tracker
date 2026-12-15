const { COOKIE_NAME, verifyToken } = require('../config/auth');
const User = require('../models/User');

module.exports = (req, res, next) => {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ message: 'Authentication required' });

  let payload;
  try {
    payload = verifyToken(token);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return res.status(401).json({ message: 'Authentication required' });
    }
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Authentication required' });
    }
    return next(error);
  }

  return User.findById(payload.sub).select('active')
    .then((user) => {
      if (!user || user.active === false) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      req.auth = { userId: payload.sub };
      return next();
    })
    .catch(next);
};
