const mysql = require('mysql2/promise');
const { db } = require('./index');

// dateStrings: DATETIME/TIME columns come back as plain 'YYYY-MM-DD HH:MM:SS' strings,
// so no hidden timezone conversion ever happens.
const pool = mysql.createPool({
  ...db,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  charset: 'utf8mb4',
});

module.exports = pool;
