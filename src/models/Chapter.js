const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
  novelId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  authorId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  number:    { type: Number, required: true },
  title:     { type: String, required: true },
  content:   { type: String, required: true },
  views:     { type: Number, default: 0 },
  wordCount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Chapter', chapterSchema);
