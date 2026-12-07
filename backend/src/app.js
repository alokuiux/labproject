const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.use(helmet());
// Allow the React dev server (and any origin listed in CLIENT_ORIGIN, comma separated)
app.use(cors({ origin: config.clientOrigin.split(',').map((s) => s.trim()), credentials: true }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
