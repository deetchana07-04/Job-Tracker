const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'jobtrack_token';
const TOKEN_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 bytes');
  }
  return secret;
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api',
  };
}

exports.COOKIE_NAME = COOKIE_NAME;
exports.cookieOptions = cookieOptions;
exports.signToken = (userId) => jwt.sign({ sub: userId }, getSecret(), { expiresIn: '7d' });
exports.verifyToken = (token) => jwt.verify(token, getSecret());
exports.TOKEN_LIFETIME_MS = TOKEN_LIFETIME_MS;
