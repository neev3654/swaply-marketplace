process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_auth_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const { signAccessToken, verifyAccessToken } = require('../src/utils/jwt');
const { serializePrivateUser, serializePublicUser } = require('../src/utils/userSerializer');
const { createRateLimiter } = require('../src/middleware/rateLimit.middleware');
const errorHandler = require('../src/middleware/error.middleware');
const HTTP_STATUS = require('../src/constants/httpStatus');

const originalUserMethods = {
  findOne: User.findOne,
  findById: User.findById,
  create: User.create,
};

function createInMemoryUserStore() {
  const users = [];

  function wrapQuery(result) {
    return {
      select() {
        return Promise.resolve(result);
      },
      then(resolve, reject) {
        return Promise.resolve(result).then(resolve, reject);
      },
    };
  }

  function attachSave(doc) {
    doc.save = async () => {
      await doc.validate();
      if (doc.isModified('password')) {
        doc.password = await bcrypt.hash(doc.password, 4);
        doc.passwordChangedAt = new Date(Date.now() - 1000);
        doc.unmarkModified('password');
      }
      doc.updatedAt = new Date();
      return doc;
    };
    return doc;
  }

  User.findOne = (filter) => {
    const email = filter?.email ? String(filter.email).toLowerCase() : null;
    const found = users.find((u) => (email ? u.email === email : false)) || null;
    return wrapQuery(found);
  };

  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return wrapQuery(found);
  };

  User.create = async (payload) => {
    const existing = users.find((u) => u.email === String(payload.email).trim().toLowerCase());
    if (existing) {
      const dupErr = new Error('E11000 duplicate key');
      dupErr.code = 11000;
      dupErr.keyPattern = { email: 1 };
      throw dupErr;
    }

    const doc = new User(payload);
    await doc.validate();
    doc.password = await bcrypt.hash(doc.password, 4);
    doc.unmarkModified('password');
    doc.createdAt = new Date();
    doc.updatedAt = new Date();
    doc.isNew = false;

    attachSave(doc);
    users.push(doc);
    return doc;
  };

  return users;
}

afterEach(() => {
  User.findOne = originalUserMethods.findOne;
  User.findById = originalUserMethods.findById;
  User.create = originalUserMethods.create;
});

describe('User model, password security & profile serializers', () => {
  it('validates schema defaults, email normalization, and hides sensitive fields in JSON', async () => {
    const user = new User({
      name: '  Aarav Sharma  ',
      email: '  AARAV@Campus.EDU  ',
      password: 'Password123',
      college: '  NIT Surat  ',
    });

    await user.validate();

    assert.equal(user.name, 'Aarav Sharma');
    assert.equal(user.email, 'aarav@campus.edu');
    assert.equal(user.college, 'NIT Surat');
    assert.equal(user.contactPreferences.showEmail, false);
    assert.equal(user.contactPreferences.showPhone, false);
    assert.equal(user.contactPreferences.preferredMethod, 'in_app');
    assert.equal(user.tokenVersion, 0);

    const json = user.toJSON();
    assert.equal(json.password, undefined);
    assert.equal(json.tokenVersion, undefined);
    assert.equal(json.passwordChangedAt, undefined);
  });

  it('compares passwords with bcryptjs and checks passwordChangedAt timestamps', async () => {
    const user = new User({
      name: 'Priya Patel',
      email: 'priya@campus.edu',
      password: await bcrypt.hash('StrongPass1', 4),
      college: 'IIT Bombay',
      passwordChangedAt: new Date(2000 * 1000),
    });

    assert.equal(await user.comparePassword('StrongPass1'), true);
    assert.equal(await user.comparePassword('WrongPass1'), false);
    assert.equal(user.changedPasswordAfter(1900), true);
    assert.equal(user.changedPasswordAfter(2100), false);
  });

  it('respects contactPreferences when serializing public vs private profiles', () => {
    const user = new User({
      name: 'Rohan Mehta',
      email: 'rohan@campus.edu',
      password: 'Password123',
      college: 'BITS Pilani',
      phone: '+91 9876543210',
      bio: 'CS sophomore selling textbooks',
      contactPreferences: {
        showEmail: false,
        showPhone: false,
        preferredMethod: 'in_app',
      },
    });

    const privateProfile = serializePrivateUser(user);
    assert.equal(privateProfile.email, 'rohan@campus.edu');
    assert.equal(privateProfile.phone, '+91 9876543210');
    assert.equal(privateProfile.password, undefined);

    const hiddenPublicProfile = serializePublicUser(user);
    assert.equal(hiddenPublicProfile.name, 'Rohan Mehta');
    assert.equal(hiddenPublicProfile.college, 'BITS Pilani');
    assert.equal(hiddenPublicProfile.email, undefined);
    assert.equal(hiddenPublicProfile.phone, undefined);

    user.contactPreferences.showEmail = true;
    user.contactPreferences.showPhone = true;
    user.contactPreferences.preferredMethod = 'phone';

    const optedInPublicProfile = serializePublicUser(user);
    assert.equal(optedInPublicProfile.email, 'rohan@campus.edu');
    assert.equal(optedInPublicProfile.phone, '+91 9876543210');
    assert.equal(optedInPublicProfile.contactPreferences.preferredMethod, 'phone');
  });
});

describe('JWT utilities', () => {
  it('signs and verifies valid JWTs with minimal claims', () => {
    const token = signAccessToken({ _id: '507f1f77bcf86cd799439011', tokenVersion: 2 });
    const decoded = verifyAccessToken(token);

    assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
    assert.equal(decoded.tokenVersion, 2);
    assert.equal(decoded.email, undefined);
    assert.equal(decoded.password, undefined);
  });

  it('rejects expired and malformed JWT tokens', () => {
    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', tokenVersion: 0 },
      process.env.JWT_SECRET,
      { expiresIn: -10, issuer: 'swaply-api', audience: 'swaply-mobile' }
    );

    assert.throws(() => verifyAccessToken(expiredToken), /expired/i);
    assert.throws(() => verifyAccessToken('not.a.valid.jwt'), /Invalid authentication token/);
  });
});

describe('Authentication & profile endpoints', () => {
  let userStore;

  beforeEach(() => {
    userStore = createInMemoryUserStore();
  });

  const validRegistrationPayload = {
    name: 'Neha Verma',
    email: '  NEHA.Verma@University.EDU ',
    password: 'Password123',
    college: 'Delhi University',
    phone: '+91 9876543210',
    bio: 'Buying engineering textbooks',
  };

  it('registers a student, normalizes email, hashes password, and omits password hash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(validRegistrationPayload);

    assert.equal(res.status, HTTP_STATUS.CREATED);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'neha.verma@university.edu');
    assert.equal(res.body.data.user.password, undefined);
    assert.equal(res.body.data.user.tokenVersion, undefined);
    assert.notEqual(userStore[0].password, validRegistrationPayload.password);
  });

  it('rejects duplicate email registration regardless of casing', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistrationPayload);

    const dupRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validRegistrationPayload, email: 'neha.verma@university.edu' });

    assert.equal(dupRes.status, HTTP_STATUS.CONFLICT);
    assert.equal(dupRes.body.success, false);
    assert.match(dupRes.body.message, /already exists/i);
  });

  it('validates registration email format, password complexity, and rejects mass assignment', async () => {
    const invalidRes = await request(app).post('/api/v1/auth/register').send({
      name: 'N',
      email: 'not-an-email',
      password: 'weak',
      college: 'DU',
      isEmailVerified: true,
    });

    assert.equal(invalidRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(invalidRes.body.success, false);
    assert.equal(invalidRes.body.message, 'Validation failed');
    assert.ok(invalidRes.body.errors.length >= 3);
  });

  it('logs in with valid credentials and returns generic error on invalid credentials', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistrationPayload);

    const loginOk = await request(app).post('/api/v1/auth/login').send({
      email: 'neha.verma@university.edu',
      password: 'Password123',
    });

    assert.equal(loginOk.status, HTTP_STATUS.OK);
    assert.equal(loginOk.body.success, true);
    assert.ok(loginOk.body.data.token);
    assert.equal(loginOk.body.data.user.password, undefined);

    const wrongPass = await request(app).post('/api/v1/auth/login').send({
      email: 'neha.verma@university.edu',
      password: 'WrongPassword1',
    });

    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@university.edu',
      password: 'Password123',
    });

    assert.equal(wrongPass.status, HTTP_STATUS.UNAUTHORIZED);
    assert.equal(unknownEmail.status, HTTP_STATUS.UNAUTHORIZED);
    assert.equal(wrongPass.body.message, 'Invalid email or password');
    assert.equal(unknownEmail.body.message, 'Invalid email or password');
  });

  it('protects /auth/me against missing, malformed, and expired tokens', async () => {
    const noAuth = await request(app).get('/api/v1/auth/me');
    assert.equal(noAuth.status, HTTP_STATUS.UNAUTHORIZED);

    const badFormat = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Token abc');
    assert.equal(badFormat.status, HTTP_STATUS.UNAUTHORIZED);

    const malformedJwt = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer malformed.jwt.token');
    assert.equal(malformedJwt.status, HTTP_STATUS.UNAUTHORIZED);

    const expiredJwt = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', tokenVersion: 0 },
      process.env.JWT_SECRET,
      { expiresIn: -5, issuer: 'swaply-api', audience: 'swaply-mobile' }
    );
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredJwt}`);
    assert.equal(expiredRes.status, HTTP_STATUS.UNAUTHORIZED);
    assert.match(expiredRes.body.message, /expired/i);
  });

  it('allows authenticated profile retrieval and permitted updates while blocking sensitive fields', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(validRegistrationPayload);
    const token = regRes.body.data.token;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, HTTP_STATUS.OK);
    assert.equal(meRes.body.data.user.email, 'neha.verma@university.edu');

    const patchRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bio: 'Updated bio for semester 5',
        contactPreferences: {
          showPhone: true,
          preferredMethod: 'phone',
        },
      });

    assert.equal(patchRes.status, HTTP_STATUS.OK);
    assert.equal(patchRes.body.data.user.bio, 'Updated bio for semester 5');
    assert.equal(patchRes.body.data.user.contactPreferences.showPhone, true);
    assert.equal(patchRes.body.data.user.contactPreferences.showEmail, false);

    // Attempt to modify protected fields via /auth/me
    const forbiddenFieldRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        email: 'attacker@evil.com',
        isEmailVerified: true,
        tokenVersion: 99,
      });

    assert.equal(forbiddenFieldRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(forbiddenFieldRes.body.success, false);
  });

  it('requires current password to change password and invalidates prior JWT sessions', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(validRegistrationPayload);
    const oldToken = regRes.body.data.token;

    const wrongCurrent = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({
        currentPassword: 'WrongPassword1',
        newPassword: 'NewPassword123',
      });
    assert.equal(wrongCurrent.status, HTTP_STATUS.UNAUTHORIZED);

    const changeRes = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword123',
      });
    assert.equal(changeRes.status, HTTP_STATUS.OK);
    assert.ok(changeRes.body.data.token);
    const newToken = changeRes.body.data.token;
    assert.notEqual(newToken, oldToken);

    // Prior token must now be rejected because tokenVersion & passwordChangedAt changed
    const oldTokenCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${oldToken}`);
    assert.equal(oldTokenCheck.status, HTTP_STATUS.UNAUTHORIZED);

    // Newly issued token works immediately
    const newTokenCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newToken}`);
    assert.equal(newTokenCheck.status, HTTP_STATUS.OK);

    // Login with new password succeeds; old password fails
    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'neha.verma@university.edu',
      password: 'Password123',
    });
    assert.equal(oldLogin.status, HTTP_STATUS.UNAUTHORIZED);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'neha.verma@university.edu',
      password: 'NewPassword123',
    });
    assert.equal(newLogin.status, HTTP_STATUS.OK);
  });
});

describe('Authentication rate limiting', () => {
  it('returns 429 Too Many Requests when attempt threshold is exceeded', async () => {
    const testApp = express();
    const limiter = createRateLimiter({
      windowMs: 60 * 1000,
      max: 2,
      skip: () => false,
      message: 'Too many authentication attempts',
    });

    testApp.post('/login', limiter, (_req, res) => res.json({ success: true }));
    testApp.use(errorHandler);

    const r1 = await request(testApp).post('/login');
    const r2 = await request(testApp).post('/login');
    const r3 = await request(testApp).post('/login');

    assert.equal(r1.status, HTTP_STATUS.OK);
    assert.equal(r2.status, HTTP_STATUS.OK);
    assert.equal(r3.status, HTTP_STATUS.TOO_MANY_REQUESTS);
    assert.equal(r3.body.success, false);
    assert.equal(r3.body.message, 'Too many authentication attempts');
  });
});
