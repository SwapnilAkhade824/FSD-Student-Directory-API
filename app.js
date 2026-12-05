const express = require('express');
const cors = require('cors');
const { getDbStatus } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/', (req, res) => {
  res.status(200).json({
    service: 'Student Directory REST API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      students: '/api/students',
    },
  });
});

app.get('/health', (req, res) => {
  const db = getDbStatus();
  if (db === 'connected') {
    return res.status(200).json({ status: 'ok', db });
  }

  return res.status(503).json({ status: 'degraded', db });
});

app.use('/api/students', studentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
