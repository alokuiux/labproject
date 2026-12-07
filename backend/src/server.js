const config = require('./config');
const app = require('./app');
const pool = require('./config/db');

(async () => {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error('\n✖ Could not connect to MySQL:', err.message);
    console.error('  Check DB_* values in backend/.env and run `npm run setup` once.\n');
    process.exit(1);
  }
  app.listen(config.port, () => {
    console.log(`✔ Clinic API running on http://localhost:${config.port}/api  (auth mode: ${config.authMode}, tz: ${process.env.TZ})`);
  });
})();
