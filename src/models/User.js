const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId:     { type: String, default: null, sparse: true },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:         { type: String, required: true, trim: true },
  password:     { type: String, default: null }, // null for Google-only accounts
  avatar:       { type: String, default: '' },
  role:         { type: String, enum: ['reader', 'admin'], default: 'reader' },
  authProvider: { type: String, enum: ['google', 'email', 'both'], default: 'email' },
  bookmarks:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'Novel' }],
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
