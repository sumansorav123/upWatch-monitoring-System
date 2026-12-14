const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authCookieOptions } = require('../config/cookie');
const { generateCsrfToken, setCsrfCookie, clearCsrfCookie } = require('../utils/csrf');
const { isEmail, isNonEmptyString } = require('../middleware/validate');

const TOKEN_EXPIRES_IN = '7d';
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function issueSession(res, userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
  res.cookie('token', token, authCookieOptions(TOKEN_MAX_AGE_MS));
  const csrfToken = generateCsrfToken();
  setCsrfCookie(res, csrfToken);
  return csrfToken;
}

function publicUser(user) {
  return { id: user._id.toString(), username: user.username, email: user.email };
}

/**
 * POST /api/auth/register — create account, set HttpOnly JWT + CSRF cookie.
 * Body: { username, email, password }
 */
async function register(req, res, next) {
  try {
    const { username, email, password } = req.body || {};
    if (!isNonEmptyString(username, 50) || !isEmail(email) || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        error: 'username (3–50 chars), valid email, and password (min 6 chars) are required',
        statusCode: 400,
      });
    }

    const existing = await User.findOne({ $or: [{ email: email.trim().toLowerCase() }, { username: username.trim() }] });
    if (existing) {
      return res.status(400).json({ error: 'Username or email already in use', statusCode: 400 });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: hash,
    });

    const csrfToken = issueSession(res, user._id);
    res.status(201).json({ user: publicUser(user), csrfToken });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login — credentials → HttpOnly JWT cookie + CSRF token.
 * Body: { email, password }
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!isEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'email and password are required', statusCode: 400 });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password', statusCode: 401 });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password', statusCode: 401 });
    }

    const csrfToken = issueSession(res, user._id);
    res.json({ user: publicUser(user), csrfToken });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout — clear HttpOnly + CSRF cookies.
 */
function logout(_req, res) {
  res.cookie('token', '', { ...authCookieOptions(0), maxAge: 0 });
  clearCsrfCookie(res);
  res.json({ ok: true });
}

/**
 * GET /api/auth/me — current user from cookie JWT.
 * Mounted behind authMiddleware.
 */
async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found', statusCode: 404 });
    }
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/auth/me — minimal profile update (decision 6).
 * Accepts { username?, password? }; email is immutable in the MVP.
 * Mounted behind authMiddleware + csrfMiddleware.
 */
async function updateMe(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found', statusCode: 404 });
    }
    const { username, password } = req.body || {};
    if (username === undefined && password === undefined) {
      return res.status(400).json({ error: 'Provide username and/or password to update', statusCode: 400 });
    }
    if (username !== undefined) {
      if (!isNonEmptyString(username, 50) || username.trim().length < 3) {
        return res.status(400).json({ error: 'username must be 3–50 chars', statusCode: 400 });
      }
      const clash = await User.findOne({ username: username.trim(), _id: { $ne: user._id } });
      if (clash) {
        return res.status(400).json({ error: 'Username already in use', statusCode: 400 });
      }
      user.username = username.trim();
    }
    if (password !== undefined) {
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'password must be at least 6 chars', statusCode: 400 });
      }
      user.password = await bcrypt.hash(password, 10);
    }
    await user.save();
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, me, updateMe };