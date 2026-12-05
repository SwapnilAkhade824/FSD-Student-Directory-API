const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects Mongoose to MongoDB using the provided URI or process.env.MONGODB_URI.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri || !uri.trim()) {
    throw new Error('MONGODB_URI is not set. Add it to your .env file before starting the server.');
  }

  await mongoose.connect(uri);

  const { host, name } = mongoose.connection;
  console.log(`Connected to MongoDB (${host || 'unknown host'}/${name || 'default'})`);
  return mongoose.connection;
}

/**
 * Returns the current Mongoose connection status string.
 */
function getDbStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'disconnected';
}

module.exports = {
  connectDB,
  getDbStatus,
};
