const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    const { host, name } = mongoose.connection;
    console.log(`MongoDB connected (host: ${host}, database: ${name})`);
  });

  mongoose.connection.on('disconnected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('MongoDB disconnected');
    }
  });

  mongoose.connection.on('error', (error) => {
    // Log only the error message — never print connection strings or credentials
    console.error('MongoDB connection error:', error.message);
  });
}

/**
 * Connect to MongoDB Atlas using Mongoose.
 * Throws if the connection fails so startup does not report readiness.
 */
async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('Cannot connect to MongoDB: MONGODB_URI is not configured');
  }

  registerConnectionListeners();

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  return mongoose.connection;
}

/**
 * Gracefully close the active MongoDB connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

/**
 * Return true only when Mongoose has an active ready connection.
 */
function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Return human-readable Mongoose connection state.
 */
function getDatabaseState() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDB,
  disconnectDB,
  isDatabaseConnected,
  getDatabaseState,
};
