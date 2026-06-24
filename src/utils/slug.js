const Novel = require('../models/Novel');

function makeSlug(title) {
  return title
    .toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function uniqueSlug(title, excludeId = null) {
  let slug  = makeSlug(title);
  let clash = await Novel.findOne({ slug, _id: { $ne: excludeId } });
  let i = 2;
  while (clash) {
    slug  = makeSlug(title) + '-' + i++;
    clash = await Novel.findOne({ slug, _id: { $ne: excludeId } });
  }
  return slug;
}

module.exports = { makeSlug, uniqueSlug };
