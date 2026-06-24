const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const User = require('../models/User');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, name: user.name, avatar: user.avatar, role: user.role },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function publicUser(user) {
  return {
    id: user._id, email: user.email, name: user.name,
    avatar: user.avatar, role: user.role, authProvider: user.authProvider,
  };
}

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: 'No credential provided' });

    const ticket = await googleClient.verifyIdToken({
      idToken:  credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { sub: googleId, email, name, picture } = ticket.getPayload();
    const ownerEmail = (process.env.OWNER_EMAIL || '').toLowerCase();
    const isOwner    = ownerEmail && email.toLowerCase() === ownerEmail;

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      user = await User.create({
        googleId, email, name, avatar: picture || '',
        role: isOwner ? 'admin' : 'reader',
        authProvider: 'google',
      });
    } else {
      let dirty = false;
      if (!user.googleId)           { user.googleId = googleId; user.authProvider = user.password ? 'both' : 'google'; dirty = true; }
      if (!user.avatar && picture)  { user.avatar = picture; dirty = true; }
      if (isOwner && user.role !== 'admin') { user.role = 'admin'; dirty = true; }
      if (dirty) await user.save();
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(401).json({ error: 'Google auth failed: ' + err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'Name, email and password required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ error: 'Email already registered' });

    const ownerEmail = (process.env.OWNER_EMAIL || '').toLowerCase();
    const isOwner    = ownerEmail && email.toLowerCase() === ownerEmail;

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password: await bcrypt.hash(password, 12),
      role: isOwner ? 'admin' : 'reader',
      authProvider: 'email',
    });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)          return res.status(401).json({ error: 'No account found with this email' });
    if (!user.password) return res.status(401).json({ error: 'This account uses Google Sign-In' });
    if (!await bcrypt.compare(password, user.password))
      return res.status(401).json({ error: 'Incorrect password' });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -googleId');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
