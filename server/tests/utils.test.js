process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { validateEnv } = require('../src/config/env');
const ApiError = require('../src/utils/ApiError');
const asyncHandler = require('../src/utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../src/utils/pagination');
const { isValidObjectId, assertValidObjectId } = require('../src/utils/objectId');
const HTTP_STATUS = require('../src/constants/httpStatus');

describe('Environment configuration validation', () => {
  const validEnv = {
    NODE_ENV: 'development',
    PORT: '5000',
    CORS_ORIGIN: '*',
    JSON_BODY_LIMIT: '1mb',
    MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/swaply',
    JWT_SECRET: 'a_very_secure_secret_string_at_least_32_chars',
    JWT_EXPIRES_IN: '7d',
    CLOUDINARY_CLOUD_NAME: 'demo_cloud',
    CLOUDINARY_API_KEY: '1234567890',
    CLOUDINARY_API_SECRET: 'demo_secret',
  };

  it('parses valid development configuration', () => {
    const config = validateEnv(validEnv);
    assert.equal(config.port, 5000);
    assert.equal(config.isDevelopment, true);
    assert.equal(config.isProduction, false);
    assert.equal(config.corsOrigin, '*');
    assert.equal(config.jsonBodyLimit, '1mb');
  });

  it('parses comma-separated CORS_ORIGIN allowlist', () => {
    const config = validateEnv({
      ...validEnv,
      NODE_ENV: 'production',
      CORS_ORIGIN: 'https://swaply.app, https://admin.swaply.app',
    });
    assert.equal(config.isProduction, true);
    assert.deepEqual(config.corsOrigin, ['https://swaply.app', 'https://admin.swaply.app']);
  });

  it('throws when required secrets are missing or placeholders outside test mode', () => {
    assert.throws(
      () =>
        validateEnv({
          ...validEnv,
          JWT_SECRET: 'your_jwt_secret_here',
          MONGODB_URI: 'mongodb+srv://<username>:<password>@<cluster>.mongodb.net/swaply',
        }),
      /Environment configuration error/
    );

    assert.throws(
      () =>
        validateEnv({
          ...validEnv,
          MONGODB_URI: 'mongodb+srv://realuser:realpass@<cluster>.mongodb.net/swaply',
        }),
      /MONGODB_URI is missing or still uses a placeholder value/
    );
  });

  it('rejects invalid NODE_ENV and PORT values', () => {
    assert.throws(() => validateEnv({ ...validEnv, NODE_ENV: 'staging' }), /Invalid NODE_ENV/);
    assert.throws(() => validateEnv({ ...validEnv, PORT: '99999' }), /Invalid PORT/);
  });

  it('allows empty external credentials when NODE_ENV=test', () => {
    const config = validateEnv({ NODE_ENV: 'test' });
    assert.equal(config.isTest, true);
    assert.equal(config.port, 5000);
  });
});

describe('Pagination utilities', () => {
  it('uses defaults for missing or invalid query values', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0 });
    assert.deepEqual(parsePagination({ page: '-3', limit: 'abc' }), {
      page: 1,
      limit: 20,
      skip: 0,
    });
  });

  it('computes skip and clamps limit to maxLimit', () => {
    assert.deepEqual(parsePagination({ page: '3', limit: '15' }), {
      page: 3,
      limit: 15,
      skip: 30,
    });
    assert.deepEqual(parsePagination({ page: '2', limit: '500' }), {
      page: 2,
      limit: 50,
      skip: 50,
    });
  });

  it('builds pagination metadata accurately', () => {
    assert.deepEqual(buildPaginationMeta({ page: 2, limit: 10, total: 25 }), {
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });

    assert.deepEqual(buildPaginationMeta({ page: 1, limit: 20, total: 0 }), {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });
});

describe('ObjectId validation utilities', () => {
  it('accepts valid 24-character hex ObjectIds', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  });

  it('rejects 12-character strings and malformed IDs', () => {
    assert.equal(isValidObjectId('123456789012'), false);
    assert.equal(isValidObjectId('not-a-valid-object-id'), false);
    assert.equal(isValidObjectId(''), false);
    assert.equal(isValidObjectId(null), false);
  });

  it('throws 400 ApiError when assertValidObjectId fails', () => {
    assert.throws(
      () => assertValidObjectId('invalid-id', 'listingId'),
      (err) => err instanceof ApiError && err.statusCode === HTTP_STATUS.BAD_REQUEST
    );
  });
});

describe('asyncHandler utility', () => {
  it('forwards rejected promises to Express next()', async () => {
    const expectedError = new Error('Async failure');
    let receivedError = null;

    const handler = asyncHandler(async () => {
      throw expectedError;
    });

    await handler({}, {}, (err) => {
      receivedError = err;
    });

    // Wait a microtask tick for Promise.resolve().catch()
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(receivedError, expectedError);
  });
});
