const express  = require('express');
const mongoose = require('mongoose');
const User     = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/bookmarks
router.get('/bookmarks', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('bookmarks');
    res.json(user?.bookmarks || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/users/bookmarks/:id — add novel to bookmarks
router.post('/bookmarks/:id', requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ error: 'Invalid novel id' });

    await User.findByIdAndUpdate(req.user.id, { $addToSet: { bookmarks: req.params.id } });
    res.json({ message: 'Bookmarked' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/users/bookmarks/:id — remove novel from bookmarks
router.delete('/bookmarks/:id', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $pull: { bookmarks: req.params.id } });
    res.json({ message: 'Bookmark removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
