process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_phase10_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const { signAccessToken } = require('../src/utils/jwt');
const HTTP_STATUS = require('../src/constants/httpStatus');

const originalUserFindById = User.findById;
const originalListingMethods = {
  create: Listing.create,
  find: Listing.find,
  findOne: Listing.findOne,
  countDocuments: Listing.countDocuments,
};

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    const value = doc[key];

    if (cond === null) {
      if (value !== null && value !== undefined) return false;
      continue;
    }

    if (
      cond &&
      typeof cond === 'object' &&
      !mongoose.isValidObjectId(cond) &&
      !(cond instanceof Date)
    ) {
      if (Array.isArray(cond.$in)) {
        if (!cond.$in.includes(value)) return false;
        continue;
      }
      if (cond.$ne !== undefined) {
        if (String(value) === String(cond.$ne)) return false;
        continue;
      }
    }

    if (String(value) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function createPhase10Store() {
  const users = [];
  const listings = [];

  function makeUser(overrides = {}) {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name: overrides.name || 'Student Seller',
      email: overrides.email || `seller-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: overrides.college || 'BITS Pilani',
      phone: overrides.phone || '+91 9811122233',
      bio: overrides.bio || 'CS senior selling textbooks and gear.',
      contactPreferences: overrides.contactPreferences || {
        showEmail: false,
        showPhone: false,
        preferredMethod: 'in_app',
      },
      isActive: overrides.isActive ?? true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    users.push(user);
    return user;
  }

  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return {
      select() {
        return Promise.resolve(found);
      },
      then(resolve, reject) {
        return Promise.resolve(found).then(resolve, reject);
      },
    };
  };

  function unpopulateSeller(doc) {
    if (doc && doc.seller && typeof doc.seller === 'object' && doc.seller._id) {
      Object.defineProperty(doc, 'seller', {
        value: doc.seller._id,
        configurable: true,
        writable: true,
        enumerable: true,
      });
    }
    return doc;
  }

  function populateListing(doc) {
    if (!doc) return null;
    const sellerId = doc.seller?._id ? doc.seller._id : doc.seller;
    const sellerObj = users.find((u) => String(u._id) === String(sellerId)) || doc.seller;
    Object.defineProperty(doc, 'seller', {
      value: sellerObj,
      configurable: true,
      writable: true,
      enumerable: true,
    });
    return doc;
  }

  Listing.create = async (payload) => {
    const doc = new Listing(payload);
    await doc.validate();
    const ts = new Date(Date.now() + listings.length * 1000);
    doc.createdAt = ts;
    doc.updatedAt = ts;
    doc.isNew = false;
    doc.populate = async () => populateListing(doc);
    doc.save = async () => {
      unpopulateSeller(doc);
      await doc.validate();
      doc.updatedAt = new Date();
      return doc;
    };
    listings.push(doc);
    return doc;
  };

  Listing.findOne = (filter) => {
    const found =
      listings.find((item) => {
        const normalized = {
          ...item.toObject(),
          seller: item.seller?._id ? item.seller._id : item.seller,
        };
        return matchesFilter(normalized, filter);
      }) || null;

    return {
      populate() {
        return Promise.resolve(found ? populateListing(found) : null);
      },
      then(resolve, reject) {
        return Promise.resolve(unpopulateSeller(found)).then(resolve, reject);
      },
    };
  };

  Listing.countDocuments = async (filter) =>
    listings.filter((item) => {
      const normalized = {
        ...item.toObject(),
        seller: item.seller?._id ? item.seller._id : item.seller,
      };
      return matchesFilter(normalized, filter);
    }).length;

  Listing.find = (filter) => {
    let results = listings.filter((item) => {
      const normalized = {
        ...item.toObject(),
        seller: item.seller?._id ? item.seller._id : item.seller,
      };
      return matchesFilter(normalized, filter);
    });

    const chain = {
      sort(sortObj) {
        const entries = Object.entries(sortObj || {});
        results = [...results].sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = a[field] ?? -1;
            const bv = b[field] ?? -1;
            if (av < bv) return dir === 1 ? -1 : 1;
            if (av > bv) return dir === 1 ? 1 : -1;
          }
          return 0;
        });
        return chain;
      },
      skip(n) {
        results = results.slice(n);
        return chain;
      },
      limit(n) {
        results = results.slice(0, n);
        return chain;
      },
      populate() {
        return Promise.resolve(results.map((doc) => populateListing(doc)));
      },
    };
    return chain;
  };

  return { users, listings, makeUser };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.create = originalListingMethods.create;
  Listing.find = originalListingMethods.find;
  Listing.findOne = originalListingMethods.findOne;
  Listing.countDocuments = originalListingMethods.countDocuments;
});

describe('Seller Profiles & Similar Listings (Phase 10)', () => {
  let store;
  let privateSeller;
  let publicSeller;
  let inactiveSeller;
  let privateToken;
  let publicToken;

  beforeEach(() => {
    store = createPhase10Store();
    privateSeller = store.makeUser({
      name: 'Private Seller',
      email: 'private@campus.edu',
      contactPreferences: { showEmail: false, showPhone: false, preferredMethod: 'in_app' },
    });
    publicSeller = store.makeUser({
      name: 'Public Seller',
      email: 'public@campus.edu',
      contactPreferences: { showEmail: true, showPhone: true, preferredMethod: 'email' },
    });
    inactiveSeller = store.makeUser({
      name: 'Inactive Seller',
      isActive: false,
    });
    privateToken = signAccessToken(privateSeller);
    publicToken = signAccessToken(publicSeller);
  });

  it('returns public seller profile respecting contactPreferences and aggregate stats', async () => {
    // Create 1 active, 1 sold, and 1 inactive listing for privateSeller
    const activeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${privateToken}`)
      .send({
        title: 'Linear Algebra Book',
        description: 'Clean textbook with solved examples.',
        category: 'Books',
        condition: 'Good',
        listingType: 'SALE',
        price: 30000,
      });

    const soldRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${privateToken}`)
      .send({
        title: 'Sold Lamp',
        description: 'LED study lamp already sold to a junior.',
        category: 'Furniture',
        condition: 'Good',
        listingType: 'FREE',
      });
    await request(app)
      .patch(`/api/v1/listings/${soldRes.body.data.listing._id}/status`)
      .set('Authorization', `Bearer ${privateToken}`)
      .send({ status: 'SOLD' });

    const hiddenRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${privateToken}`)
      .send({
        title: 'Hidden Draft',
        description: 'Deactivated item that must stay private.',
        category: 'Other',
        condition: 'Good',
        listingType: 'FREE',
      });
    await request(app)
      .patch(`/api/v1/listings/${hiddenRes.body.data.listing._id}/visibility`)
      .set('Authorization', `Bearer ${privateToken}`)
      .send({ isActive: false });

    const privProfile = await request(app).get(`/api/v1/users/${privateSeller._id}`);
    assert.equal(privProfile.status, HTTP_STATUS.OK);
    assert.equal(privProfile.body.data.seller.email, undefined);
    assert.equal(privProfile.body.data.seller.phone, undefined);
    assert.equal(privProfile.body.data.stats.activeListings, 1);
    assert.equal(privProfile.body.data.stats.soldListings, 1);

    // Public seller exposes email/phone as permitted
    const pubProfile = await request(app).get(`/api/v1/users/${publicSeller._id}`);
    assert.equal(pubProfile.status, HTTP_STATUS.OK);
    assert.equal(pubProfile.body.data.seller.email, 'public@campus.edu');
    assert.equal(pubProfile.body.data.seller.phone, '+91 9811122233');

    // Seller active listings excludes sold & inactive
    const sellerListings = await request(app).get(
      `/api/v1/users/${privateSeller._id}/listings`
    );
    assert.equal(sellerListings.status, HTTP_STATUS.OK);
    assert.equal(sellerListings.body.data.listings.length, 1);
    assert.equal(
      sellerListings.body.data.listings[0]._id,
      activeRes.body.data.listing._id
    );

    // Inactive seller returns 404
    const inactiveRes = await request(app).get(`/api/v1/users/${inactiveSeller._id}`);
    assert.equal(inactiveRes.status, HTTP_STATUS.NOT_FOUND);
  });

  it('returns similar listings excluding the target listing and unavailable items', async () => {
    const targetRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${privateToken}`)
      .send({
        title: 'Algorithms Textbook',
        description: 'CLRS algorithms textbook in great condition.',
        category: 'Books',
        condition: 'Like New',
        listingType: 'SALE',
        price: 50000,
      });

    const similarBookRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${publicToken}`)
      .send({
        title: 'Data Structures Textbook',
        description: 'Companion textbook for algorithms course.',
        category: 'Books',
        condition: 'Like New',
        listingType: 'SALE',
        price: 48000,
      });

    await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${publicToken}`)
      .send({
        title: 'Wooden Desk',
        description: 'Sturdy wooden study desk for hostel room.',
        category: 'Furniture',
        condition: 'Good',
        listingType: 'SALE',
        price: 200000,
      });

    const soldBookRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${publicToken}`)
      .send({
        title: 'Sold Algorithms Book',
        description: 'Already sold copy.',
        category: 'Books',
        condition: 'Good',
        listingType: 'SALE',
        price: 40000,
      });
    await request(app)
      .patch(`/api/v1/listings/${soldBookRes.body.data.listing._id}/status`)
      .set('Authorization', `Bearer ${publicToken}`)
      .send({ status: 'SOLD' });

    const targetId = targetRes.body.data.listing._id;
    const simRes = await request(app).get(`/api/v1/listings/${targetId}/similar`);

    assert.equal(simRes.status, HTTP_STATUS.OK);
    const ids = simRes.body.data.listings.map((l) => l._id);
    assert.equal(ids.includes(targetId), false);
    assert.equal(ids.includes(soldBookRes.body.data.listing._id), false);
    assert.equal(simRes.body.data.listings[0]._id, similarBookRes.body.data.listing._id);
  });
});
