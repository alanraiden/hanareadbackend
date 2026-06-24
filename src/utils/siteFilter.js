/**
 * Site filter — currently disabled so all sites show all novels.
 * When you're ready to split content per site, replace this with
 * proper ObjectId-based filtering using a Site collection.
 */
function siteFilter(siteId) {
  return {}; // no filter — return everything
}

module.exports = { siteFilter };