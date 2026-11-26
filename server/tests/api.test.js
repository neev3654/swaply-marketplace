process.env.NODE_ENV = 'test';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const request = require('supertest');
const { z } = require('zod');

const app = require('../src/app');
const { validate, validateObjectId } = require('../src/middleware/validate.middleware');
const { paginationQuerySchema } = require('../src/validators/common.validator');
const errorHandler = require('../src/middleware/error.middleware');
const HTTP_STATUS = require('../src/constants/httpStatus');

const originalDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

function mockMongooseReadyState(state) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    get: () => state,
  });
}

afterEach(() => {
  process.env.NODE_ENV = 'test';
  if (originalDescriptor) {
    Object.defineProperty(mongoose.connection, 'readyState', originalDescriptor);
  } else {
    delete mongoose.connection.readyState;
  }
});

describe('Core API endpoints and security headers', () => {
  it('GET / returns API metadata and helmet security headers', async () => {
    const res = await request(app).get('/');

    assert.equal(res.status, HTTP_STATUS.OK);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Swaply API is running');
    assert.equal(res.body.data.version, '1.0.0');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('GET /api/v1/health returns 503 when database is disconnected', async () => {
    mockMongooseReadyState(0);

    const res = await request(app).get('/api/v1/health');

    assert.equal(res.status, HTTP_STATUS.SERVICE_UNAVAILABLE);
    assert.equal(res.body.success, false);
    assert.equal(res.body.database, 'disconnected');
    assert.ok(res.body.timestamp);
    assert.equal(typeof res.body.uptime, 'number');
  });

  it('GET /api/v1/health returns 200 when database is connected', async () => {
    mockMongooseReadyState(1);

    const res = await request(app).get('/api/v1/health');

    assert.equal(res.status, HTTP_STATUS.OK);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Swaply API is healthy');
    assert.equal(res.body.database, 'connected');
  });
});

describe('Error handling & invalid requests', () => {
  it('returns consistent 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/non-existent-route');

    assert.equal(res.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Route not found/);
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"brokenJson": ');

    assert.equal(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Malformed JSON in request body');
  });

  it('returns 413 when JSON payload exceeds configured size limit', async () => {
    const oversizedPayload = JSON.stringify({ data: 'x'.repeat(1100 * 1024) });
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send(oversizedPayload);

    assert.equal(res.status, HTTP_STATUS.PAYLOAD_TOO_LARGE);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /maximum allowed size/i);
  });
});

describe('Validation and centralized database error normalization', () => {
  function createTestApp() {
    const testApp = express();
    testApp.use(express.json());

    testApp.get(
      '/items/:itemId',
      validateObjectId('itemId'),
      validate({ query: paginationQuerySchema }),
      (req, res) => {
        res.json({
          success: true,
          itemId: req.validated.params.itemId,
          pagination: req.validated.query,
        });
      }
    );

    testApp.post(
      '/items',
      validate({
        body: z.object({
          title: z.string().min(3, 'Title must be at least 3 characters'),
        }),
      }),
      (req, res) => {
        res.status(201).json({ success: true, data: req.validated.body });
      }
    );

    testApp.get('/trigger-cast-error', () => {
      const err = new Error('Cast failed');
      err.name = 'CastError';
      err.path = 'listingId';
      throw err;
    });

    testApp.get('/trigger-duplicate-error', () => {
      const err = new Error('E11000 duplicate key');
      err.code = 11000;
      err.keyPattern = { email: 1 };
      throw err;
    });

    testApp.get('/trigger-unexpected-error', () => {
      throw new Error('Sensitive internal database failure detail');
    });

    testApp.use(errorHandler);
    return testApp;
  }

  it('validates ObjectId params and pagination query parameters', async () => {
    const testApp = createTestApp();

    const invalidIdRes = await request(testApp).get('/items/bad-id');
    assert.equal(invalidIdRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(invalidIdRes.body.success, false);
    assert.equal(invalidIdRes.body.errors[0].field, 'itemId');

    const validRes = await request(testApp).get('/items/507f1f77bcf86cd799439011?page=2&limit=10');
    assert.equal(validRes.status, HTTP_STATUS.OK);
    assert.deepEqual(validRes.body.pagination, { page: 2, limit: 10 });
  });

  it('returns structured field errors on Zod body validation failure', async () => {
    const testApp = createTestApp();

    const res = await request(testApp).post('/items').send({ title: 'ab' });
    assert.equal(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Validation failed');
    assert.equal(res.body.errors[0].field, 'title');
  });

  it('normalizes Mongoose CastError and duplicate key errors', async () => {
    const testApp = createTestApp();

    const castRes = await request(testApp).get('/trigger-cast-error');
    assert.equal(castRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(castRes.body.message, 'Invalid listingId format');

    const dupRes = await request(testApp).get('/trigger-duplicate-error');
    assert.equal(dupRes.status, HTTP_STATUS.CONFLICT);
    assert.equal(dupRes.body.errors[0].field, 'email');
  });

  it('hides internal error messages and stack traces in production mode', async () => {
    const testApp = createTestApp();
    process.env.NODE_ENV = 'production';

    const res = await request(testApp).get('/trigger-unexpected-error');
    assert.equal(res.status, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Internal server error');
    assert.equal(res.body.stack, undefined);
  });
});
