const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { env } = require('./config/env');
const HTTP_STATUS = require('./constants/httpStatus');
const ApiError = require('./utils/ApiError');
const { sendSuccess } = require('./utils/apiResponse');
const apiV1Routes = require('./routes');
const notFoundHandler = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

function buildCorsOptions(corsOrigin) {
  if (corsOrigin === '*') {
    return {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };
  }

  return {
    origin(requestOrigin, callback) {
      // Allow mobile native requests and CLI tools without an Origin header
      if (!requestOrigin || corsOrigin.includes(requestOrigin)) {
        return callback(null, true);
      }
      return callback(new ApiError(HTTP_STATUS.FORBIDDEN, 'Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  };
}

const app = express();

// Trust reverse proxy headers in production (e.g., Render)
if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors(buildCorsOptions(env.corsOrigin)));

// HTTP request logging (skip during automated tests)
if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Body parsers with explicit payload size limits
app.use(express.json({ limit: env.jsonBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: env.jsonBodyLimit }));

// Root endpoint
app.get('/', (_req, res) => {
  return sendSuccess(res, {
    message: 'Swaply API is running',
    data: {
      version: '1.0.0',
      environment: env.nodeEnv,
    },
  });
});

// Versioned REST API routes
app.use('/api/v1', apiV1Routes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
