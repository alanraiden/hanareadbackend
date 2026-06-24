const cron  = require('node-cron');
const Novel = require('../src/models/Novel');

// Reset daily views — every day at midnight UTC
cron.schedule('0 0 * * *', async () => {
  try {
    await Novel.updateMany({}, { $set: { viewsToday: 0 } });
    console.log('[cron] viewsToday reset');
  } catch (err) {
    console.error('[cron] daily reset failed:', err.message);
  }
});

// Reset weekly views — every Monday at midnight UTC
cron.schedule('0 0 * * 1', async () => {
  try {
    await Novel.updateMany({}, { $set: { viewsWeek: 0 } });
    console.log('[cron] viewsWeek reset');
  } catch (err) {
    console.error('[cron] weekly reset failed:', err.message);
  }
});

// Reset monthly views — 1st of every month at midnight UTC
cron.schedule('0 0 1 * *', async () => {
  try {
    await Novel.updateMany({}, { $set: { viewsMonth: 0 } });
    console.log('[cron] viewsMonth reset');
  } catch (err) {
    console.error('[cron] monthly reset failed:', err.message);
  }
});
