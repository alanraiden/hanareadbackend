const express = require('express');
const Novel   = require('../models/Novel');
const Chapter = require('../models/Chapter');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Helper — resolve slug to novel document
async function findNovel(slug) {
  return Novel.findOne({ slug });
}

// GET /api/chapters/:slug — chapter list (metadata only, no content)
router.get('/:slug', async (req, res) => {
  try {
    const novel = await findNovel(req.params.slug);
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    const chapters = await Chapter.find({ novelId: novel._id })
      .sort({ number: 1 })
      .select('-content');

    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chapters/:slug/:num — read a chapter
router.get('/:slug/:num', async (req, res) => {
  try {
    const novel = await findNovel(req.params.slug);
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    const chapter = await Chapter.findOneAndUpdate(
      { novelId: novel._id, number: Number(req.params.num) },
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chapters/:slug — add a chapter (admin only)
router.post('/:slug', requireAdmin, async (req, res) => {
  try {
    const novel = await findNovel(req.params.slug);
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    const { chapter_num, title, content } = req.body;
    if (!chapter_num || !title || !content)
      return res.status(400).json({ error: 'chapter_num, title and content are required' });

    const exists = await Chapter.findOne({ novelId: novel._id, number: Number(chapter_num) });
    if (exists) return res.status(400).json({ error: `Chapter ${chapter_num} already exists` });

    const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
    const chapter   = await Chapter.create({
      novelId:  novel._id,
      authorId: req.user.id,
      number:   Number(chapter_num),
      title,
      content,
      wordCount,
    });

    // Keep novel's chapterCount in sync
    const count = await Chapter.countDocuments({ novelId: novel._id });
    await Novel.findByIdAndUpdate(novel._id, { chapterCount: count, updatedAt: new Date() });

    res.status(201).json(chapter);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/chapters/:slug/:num — remove a chapter (admin only)
router.delete('/:slug/:num', requireAdmin, async (req, res) => {
  try {
    const novel = await findNovel(req.params.slug);
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    const chapter = await Chapter.findOneAndDelete({
      novelId: novel._id,
      number:  Number(req.params.num),
    });
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    const count = await Chapter.countDocuments({ novelId: novel._id });
    await Novel.findByIdAndUpdate(novel._id, { chapterCount: count });

    res.json({ message: 'Chapter deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
