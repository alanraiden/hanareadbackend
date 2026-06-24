const express = require('express');
const Comment = require('../models/Comment');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/comments?novelId=&chapterNum=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const { novelId, chapterNum, page = 1, limit = 20 } = req.query;
    if (!novelId) return res.status(400).json({ error: 'novelId is required' });

    const filter = { novelId };
    if (chapterNum !== undefined) {
      filter.chapterNum = (chapterNum === 'null' || chapterNum === '')
        ? null
        : Number(chapterNum);
    }

    const comments = await Comment.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Comment.countDocuments(filter);
    res.json({ comments, total, pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/comments
router.post('/', requireAuth, async (req, res) => {
  try {
    const { novelId, chapterNum, text } = req.body;
    if (!novelId)      return res.status(400).json({ error: 'novelId is required' });
    if (!text?.trim()) return res.status(400).json({ error: 'Comment cannot be empty' });
    if (text.length > 1000) return res.status(400).json({ error: 'Comment too long (max 1000 chars)' });

    const comment = await Comment.create({
      novelId,
      chapterNum: chapterNum != null ? Number(chapterNum) : null,
      userId:     req.user.id,
      userName:   req.user.name,
      userAvatar: req.user.avatar || '',
      text:       text.trim(),
    });

    res.status(201).json(comment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/comments/:id/like — toggle like
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const idx = comment.likes.findIndex(id => id.toString() === req.user.id);
    if (idx === -1) comment.likes.push(req.user.id);
    else            comment.likes.splice(idx, 1);

    await comment.save();
    res.json({ likes: comment.likes.length, liked: idx === -1 });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/comments/:id — own comment or admin
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const isOwner = comment.userId.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Not allowed' });

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
