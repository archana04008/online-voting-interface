const jwt = require('jsonwebtoken');
const { settings } = require('./config');

const fail = (res, message, status = 400) => res.status(status).json({ error: message });

// Allows only logged-in users, optionally restricted to one role.
const requireLogin = (role) => (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const user = jwt.verify(token, settings.jwtSecret);
    if (role && user.role !== role) return fail(res, 'You are not allowed to do this', 403);
    req.user = user;
    next();
  } catch {
    fail(res, 'Please log in again', 401);
  }
};

// Wraps async route handlers so unexpected errors become a clean JSON reply.
const safely = (handler) => (req, res) =>
  handler(req, res).catch((err) => {
    console.error(err);
    fail(res, 'Something went wrong on the server', 500);
  });

module.exports = { fail, requireLogin, safely };
