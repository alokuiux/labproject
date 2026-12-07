require('dotenv').config();

// Every "now" and every stored DATETIME is interpreted in the clinic timezone.
process.env.TZ = process.env.CLINIC_TZ || 'Asia/Dhaka';

module.exports = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  authMode: (process.env.AUTH_MODE || 'jwt').toLowerCase(),
  stubUserId: process.env.STUB_USER_ID || '1',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'clinic_booking',
  },
  rules: require('./rules'),
};
