require('dotenv').config();
require('./src/config/db');
require('./cron/viewReset');

const app  = require('./app');
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => console.log(`✓ network-api running on port ${PORT}`));
