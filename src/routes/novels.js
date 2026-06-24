const express = require('express');
const Novel   = require('../models/Novel');
const { requireAdmin, requireAuth } = require('../middleware/auth');
const { handleUpload } = require('../middleware/upload');
const { cloudinary, cloudinaryReady } = require('../config/cloudinary');
const { uniqueSlug } = require('../utils/slug');
const { siteFilter } = require('../utils/siteFilter');

const router = express.Router();

const SORT_MAP = {
  rating:   { rating: -1 },
  views:    { views: -1 },
  today:    { viewsToday: -1 },
  week:     { viewsWeek: -1 },
  month:    { viewsMonth: -1 },
  new:      { updatedAt: -1 },
  added:    { createdAt: -1 },
  chapters: { chapterCount: -1 },
};

// GET /api/novels
router.get('/', async (req, res) => {
  try {
    const { genre, status, sort = 'rating', search, limit = 20, page = 1, site, authorId } = req.query;

    const filter = { ...siteFilter(site) };
    if (genre)    filter.genres   = genre;
    if (status)   filter.status   = status;
    if (authorId) filter.authorId = authorId;
    if (search) {
      filter.$or = [
        { title:  { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { tags:   { $regex: search, $options: 'i' } },
      ];
    }

    const novels = await Novel.find(filter)
      .sort(SORT_MAP[sort] || { rating: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Novel.countDocuments(filter);
    res.json({ novels, total, pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/novels/trending
router.get('/trending', async (req, res) => {
  try {
    const { limit = 10, site } = req.query;
    const novels = await Novel.find(siteFilter(site))
      .sort({ viewsWeek: -1 })
      .limit(Number(limit));
    res.json(novels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/novels/:slug
router.get('/:slug', async (req, res) => {
  try {
    const novel = await Novel.findOneAndUpdate(
      { slug: req.params.slug },
      { $inc: { views: 1, viewsToday: 1, viewsWeek: 1, viewsMonth: 1 } },
      { new: true }
    );
    if (!novel) return res.status(404).json({ error: 'Novel not found' });
    res.json(novel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/novels
router.post('/', requireAdmin, handleUpload, async (req, res) => {
  try {
    const { title, author, description, genres, tags, status, isOriginal, sites } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const novel = await Novel.create({
      title,
      slug:          await uniqueSlug(title),
      author:        author || req.user.name,
      authorId:      req.user.id,
      description:   description || '',
      status:        status      || 'ongoing',
      genres:        JSON.parse(genres  || '[]'),
      tags:          JSON.parse(tags    || '[]'),
      sites:         JSON.parse(sites   || '[]'),
      cover:         cloudinaryReady ? (req.file?.path     || '') : '',
      coverPublicId: cloudinaryReady ? (req.file?.filename || '') : '',
      isOriginal:    isOriginal === 'true' || isOriginal === true,
    });

    res.status(201).json(novel);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/novels/:slug
router.patch('/:slug', requireAdmin, handleUpload, async (req, res) => {
  try {
    const novel = await Novel.findOne({ slug: req.params.slug });
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    const { title, author, description, genres, tags, status, isOriginal, sites } = req.body;

    if (title && title !== novel.title) novel.slug = await uniqueSlug(title, novel._id);
    if (title)       novel.title       = title;
    if (author)      novel.author      = author;
    if (description !== undefined) novel.description = description;
    if (status)      novel.status      = status;
    if (genres)      novel.genres      = JSON.parse(genres);
    if (tags)        novel.tags        = JSON.parse(tags);
    if (sites)       novel.sites       = JSON.parse(sites);
    if (isOriginal !== undefined) novel.isOriginal = isOriginal === 'true' || isOriginal === true;

    if (cloudinaryReady && req.file) {
      if (novel.coverPublicId)
        await cloudinary.uploader.destroy(novel.coverPublicId).catch(() => {});
      novel.cover         = req.file.path;
      novel.coverPublicId = req.file.filename;
    }

    await novel.save();
    res.json(novel);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/novels/:slug
router.delete('/:slug', requireAdmin, async (req, res) => {
  try {
    const novel = await Novel.findOne({ slug: req.params.slug });
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    if (cloudinaryReady && novel.coverPublicId)
      await cloudinary.uploader.destroy(novel.coverPublicId).catch(() => {});

    const Chapter = require('../models/Chapter');
    const Comment = require('../models/Comment');
    await Promise.all([
      Chapter.deleteMany({ novelId: novel._id }),
      Comment.deleteMany({ novelId: novel._id }),
      Novel.findByIdAndDelete(novel._id),
    ]);

    res.json({ message: 'Novel and all associated data deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/novels/:slug/rate
router.post('/:slug/rate', requireAuth, async (req, res) => {
  try {
    const { score } = req.body;
    if (!score || score < 1 || score > 5)
      return res.status(400).json({ error: 'Score must be between 1 and 5' });

    const novel = await Novel.findOne({ slug: req.params.slug });
    if (!novel) return res.status(404).json({ error: 'Novel not found' });

    novel.rating = Math.round(
      (((novel.rating * novel.ratingCount) + Number(score)) / (novel.ratingCount + 1)) * 10
    ) / 10;
    novel.ratingCount += 1;
    await novel.save();

    res.json({ rating: novel.rating, ratingCount: novel.ratingCount });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
