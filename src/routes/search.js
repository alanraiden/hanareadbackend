const express = require('express');
const Novel   = require('../models/Novel');
const { siteFilter } = require('../utils/siteFilter');

const router = express.Router();

// GET /api/search?q=&site=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const { q, site, page = 1, limit = 20 } = req.query;
    if (!q?.trim()) return res.json({ novels: [], total: 0, pages: 0 });

    const filter = {
      ...siteFilter(site),
      $or: [
        { title:  { $regex: q, $options: 'i' } },
        { author: { $regex: q, $options: 'i' } },
        { tags:   { $regex: q, $options: 'i' } },
      ],
    };

    const novels = await Novel.find(filter)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Novel.countDocuments(filter);
    res.json({ novels, total, pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
