const mongoose = require('mongoose');

const novelSchema = new mongoose.Schema({
  title:         { type: String, required: true },
  slug:          { type: String, unique: true, sparse: true },
  author:        { type: String, required: true },
  authorId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cover:         { type: String, default: '' },
  coverPublicId: { type: String, default: '' },
  description:   { type: String, default: '' },
  genres:        [String],
  tags:          [String],
  status:        { type: String, enum: ['ongoing', 'completed'], default: 'ongoing' },
  rating:        { type: Number, default: 0 },
  ratingCount:   { type: Number, default: 0 },
  views:         { type: Number, default: 0 },
  viewsToday:    { type: Number, default: 0 },
  viewsWeek:     { type: Number, default: 0 },
  viewsMonth:    { type: Number, default: 0 },
  chapterCount:  { type: Number, default: 0 },
  isOriginal:    { type: Boolean, default: false },
  // Multi-site support: which sites show this novel.
  // Empty array = show on ALL sites (so existing idenwebstudio novels need no migration).
  sites:         { type: [String], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Novel', novelSchema);
