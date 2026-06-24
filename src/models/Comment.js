const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  novelId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  chapterNum: { type: Number, default: null }, // null = novel-level comment
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  userName:   { type: String, required: true },
  userAvatar: { type: String, default: '' },
  text:       { type: String, required: true, maxlength: 1000 },
  likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isGhost:    { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Comment', commentSchema);
