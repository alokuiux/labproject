// Creates clinic_booking (if missing) and recreates all tables from database/schema.sql.
// Works with XAMPP/phpMyAdmin MySQL and MariaDB installations.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { db } = require('../config');

(async () => {
  const conn = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    multipleStatements: true,
  });

  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.query(`USE \`${db.database}\``);

  const sql = fs.readFileSync(
    path.join(__dirname, '../../../database/schema.sql'),
    'utf8'
  );

  // schema.sql is self-contained, so it also works when imported directly.
  await conn.query(sql);
  await conn.end();
  console.log(`✔ Database "${db.database}" is ready with all tables.`);
})().catch((e) => {
  console.error('✖ init failed:', e.message);
  console.error('Check that MySQL is running and backend/.env has the correct DB_HOST, DB_USER and DB_PASSWORD.');
  process.exit(1);
});
