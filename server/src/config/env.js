const path = require('path');
const dotenv = require('dotenv');

// Load .env from server/ root when not running automated tests
if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
}

const ALLOWED_NODE_ENVS = ['development', 'test', 'production'];

const PLACEHOLDER_VALUES = new Set([
  'your_jwt_secret_here',
  'your_cloud_name',
  'your_api_key',
  'your_api_secret',
]);

const isPlaceholder = (value) => {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  if (PLACEHOLDER_VALUES.has(trimmed)) return true;
  if (/<username>|<password>|<cluster>/i.test(trimmed)) return true;
  return false;
};

/**
 * Validate and normalize backend environment configuration.
 * Never logs secret values; reports only missing or invalid variable names.
 */
function validateEnv(rawEnv = process.env) {
  const nodeEnv = (rawEnv.NODE_ENV || 'development').trim();
  if (!ALLOWED_NODE_ENVS.includes(nodeEnv)) {
    throw new Error(
      `Invalid NODE_ENV "${nodeEnv}". Must be one of: ${ALLOWED_NODE_ENVS.join(', ')}`
    );
  }

  const port = Number(rawEnv.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid PORT environment variable. Must be an integer between 1 and 65535.');
  }

  const isTest = nodeEnv === 'test';
  const errors = [];

  if (!isTest) {
    const requiredVars = [
      'MONGODB_URI',
      'JWT_SECRET',
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ];

    for (const key of requiredVars) {
      if (isPlaceholder(rawEnv[key])) {
        errors.push(`${key} is missing or still uses a placeholder value`);
      }
    }

    const mongoUri = (rawEnv.MONGODB_URI || '').trim();
    if (
      mongoUri &&
      !isPlaceholder(mongoUri) &&
      !mongoUri.startsWith('mongodb://') &&
      !mongoUri.startsWith('mongodb+srv://')
    ) {
      errors.push('MONGODB_URI must start with mongodb:// or mongodb+srv://');
    }

    const jwtSecret = (rawEnv.JWT_SECRET || '').trim();
    if (jwtSecret && !isPlaceholder(jwtSecret) && jwtSecret.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Environment configuration error:\n - ${errors.join('\n - ')}`);
  }

  const rawCorsOrigin = (rawEnv.CORS_ORIGIN || '*').trim();
  const corsOrigin =
    rawCorsOrigin === '*'
      ? '*'
      : rawCorsOrigin
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean);

  return Object.freeze({
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isDevelopment: nodeEnv === 'development',
    isTest,
    port,
    corsOrigin,
    jsonBodyLimit: (rawEnv.JSON_BODY_LIMIT || '1mb').trim(),
    mongoUri: (rawEnv.MONGODB_URI || '').trim(),
    jwt: Object.freeze({
      secret: (rawEnv.JWT_SECRET || '').trim(),
      expiresIn: (rawEnv.JWT_EXPIRES_IN || '7d').trim(),
    }),
    cloudinary: Object.freeze({
      cloudName: (rawEnv.CLOUDINARY_CLOUD_NAME || '').trim(),
      apiKey: (rawEnv.CLOUDINARY_API_KEY || '').trim(),
      apiSecret: (rawEnv.CLOUDINARY_API_SECRET || '').trim(),
    }),
  });
}

const env = validateEnv();

module.exports = {
  env,
  validateEnv,
};
