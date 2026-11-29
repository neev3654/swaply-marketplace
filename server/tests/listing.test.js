process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_listing_suite_12345';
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

const originalUserMethods = {
  findById: User.findById,
};

const originalListingMethods = {
  create: Listing.create,
  find: Listing.find,
  findOne: Listing.findOne,
  countDocuments: Listing.countDocuments,
};

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      const orMatched = cond.some((sub) => matchesFilter(doc, sub));
      if (!orMatched) return false;
      continue;
    }

    const value = doc[key];

    if (cond === null) {
      if (value !== null && value !== undefined) return false;
      continue;
    }

    if (cond instanceof RegExp) {
      if (!cond.test(String(value || ''))) return false;
      continue;
    }

    if (cond && typeof cond === 'object' && !mongoose.isValidObjectId(cond) && !(cond instanceof Date)) {
      if (Array.isArray(cond.$in)) {
        if (!cond.$in.includes(value)) return false;
        continue;
      }
    }

    if (String(value) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function createInMemoryStores() {
  const users = [];
  const listings = [];

  function makeUser(overrides = {}) {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name: overrides.name || 'Test Student',
      email: overrides.email || `student-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: overrides.college || 'IIT Delhi',
      phone: overrides.phone || '+91 9876543210',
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

  function attachDocMethods(doc) {
    doc.populate = async () => populateListing(doc);
    doc.save = async () => {
      unpopulateSeller(doc);
      await doc.validate();
      doc.updatedAt = new Date();
      return doc;
    };
    return doc;
  }

  Listing.create = async (payload) => {
    const doc = new Listing(payload);
    await doc.validate();
    const now = new Date(Date.now() + listings.length * 100);
    doc.createdAt = now;
    doc.updatedAt = now;
    doc.isNew = false;
    attachDocMethods(doc);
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

  Listing.countDocuments = async (filter) => {
    return listings.filter((item) => {
      const normalized = {
        ...item.toObject(),
        seller: item.seller?._id ? item.seller._id : item.seller,
      };
      return matchesFilter(normalized, filter);
    }).length;
  };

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
  User.findById = originalUserMethods.findById;
  Listing.create = originalListingMethods.create;
  Listing.find = originalListingMethods.find;
  Listing.findOne = originalListingMethods.findOne;
  Listing.countDocuments = originalListingMethods.countDocuments;
});

describe('Listings API (Phase 06)', () => {
  let store;
  let seller;
  let otherUser;
  let sellerToken;
  let otherToken;

  beforeEach(() => {
    store = createInMemoryStores();
    seller = store.makeUser({
      name: 'Aarav Patel',
      email: 'aarav@campus.edu',
      college: 'IIT Bombay',
      contactPreferences: { showEmail: false, showPhone: true, preferredMethod: 'phone' },
    });
    otherUser = store.makeUser({
      name: 'Riya Verma',
      email: 'riya@campus.edu',
      college: 'IIT Bombay',
    });
    sellerToken = signAccessToken(seller);
    otherToken = signAccessToken(otherUser);
  });

  it('creates SALE, FREE, and EXCHANGE listings with strict type rules and seller derivation', async () => {
    const unauthRes = await request(app).post('/api/v1/listings').send({
      title: 'Calculus Textbook',
      description: 'Clean 3rd edition calculus textbook with no highlights.',
      category: 'Books',
      condition: 'Like New',
      listingType: 'SALE',
      price: 35000,
    });
    assert.equal(unauthRes.status, HTTP_STATUS.UNAUTHORIZED);

    const saleRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Engineering Mechanics',
        description: 'Well maintained textbook for first year engineering students.',
        category: 'Books',
        condition: 'Excellent',
        listingType: 'SALE',
        price: 45000,
      });

    assert.equal(saleRes.status, HTTP_STATUS.CREATED);
    assert.equal(saleRes.body.data.listing.listingType, 'SALE');
    assert.equal(saleRes.body.data.listing.price, 45000);
    assert.equal(saleRes.body.data.listing.status, 'AVAILABLE');
    assert.equal(saleRes.body.data.listing.isActive, true);
    assert.equal(saleRes.body.data.listing.seller._id, String(seller._id));
    assert.equal(saleRes.body.data.listing.seller.email, undefined); // showEmail is false
    assert.equal(saleRes.body.data.listing.seller.phone, '+91 9876543210'); // showPhone is true

    const freeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Lab Coat Size M',
        description: 'Giving away my clean chemistry lab coat after graduation.',
        category: 'Other',
        condition: 'Good',
        listingType: 'FREE',
      });

    assert.equal(freeRes.status, HTTP_STATUS.CREATED);
    assert.equal(freeRes.body.data.listing.price, 0);

    const exchangeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Scientific Calculator',
        description: 'Casio fx-991EX in great working condition with cover.',
        category: 'Electronics',
        condition: 'Like New',
        listingType: 'EXCHANGE',
        exchangePreference: 'Looking for a Python programming textbook',
      });

    assert.equal(exchangeRes.status, HTTP_STATUS.CREATED);
    assert.equal(exchangeRes.body.data.listing.price, null);
    assert.match(exchangeRes.body.data.listing.exchangePreference, /Python/);
  });

  it('rejects invalid categories, conditions, prices, and mass-assignment fields', async () => {
    const invalidCategory = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Vehicles',
        condition: 'Good',
        listingType: 'FREE',
      });
    assert.equal(invalidCategory.status, HTTP_STATUS.BAD_REQUEST);

    const invalidCondition = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Books',
        condition: 'Broken',
        listingType: 'FREE',
      });
    assert.equal(invalidCondition.status, HTTP_STATUS.BAD_REQUEST);

    const floatPrice = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Books',
        condition: 'Good',
        listingType: 'SALE',
        price: 99.5,
      });
    assert.equal(floatPrice.status, HTTP_STATUS.BAD_REQUEST);

    const freeWithPrice = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Books',
        condition: 'Good',
        listingType: 'FREE',
        price: 1000,
      });
    assert.equal(freeWithPrice.status, HTTP_STATUS.BAD_REQUEST);

    const exchangeNoPref = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Books',
        condition: 'Good',
        listingType: 'EXCHANGE',
      });
    assert.equal(exchangeNoPref.status, HTTP_STATUS.BAD_REQUEST);

    const massAssign = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Valid Title',
        description: 'Valid description with enough length.',
        category: 'Books',
        condition: 'Good',
        listingType: 'FREE',
        seller: String(otherUser._id),
      });
    assert.equal(massAssign.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('enforces ownership on edit, visibility, status, and soft delete', async () => {
    const created = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Study Desk Lamp',
        description: 'Warm LED desk lamp with adjustable arm and USB port.',
        category: 'Furniture',
        condition: 'Excellent',
        listingType: 'SALE',
        price: 60000,
      });

    const id = created.body.data.listing._id;

    // Another user cannot edit, toggle visibility, update status, or delete
    const editForbidden = await request(app)
      .patch(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Hijacked Title' });
    assert.equal(editForbidden.status, HTTP_STATUS.FORBIDDEN);

    const visForbidden = await request(app)
      .patch(`/api/v1/listings/${id}/visibility`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ isActive: false });
    assert.equal(visForbidden.status, HTTP_STATUS.FORBIDDEN);

    const statusForbidden = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ status: 'SOLD' });
    assert.equal(statusForbidden.status, HTTP_STATUS.FORBIDDEN);

    const deleteForbidden = await request(app)
      .delete(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    assert.equal(deleteForbidden.status, HTTP_STATUS.FORBIDDEN);

    // Owner can edit and convert SALE -> FREE
    const ownerEdit = await request(app)
      .patch(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ listingType: 'FREE' });
    assert.equal(ownerEdit.status, HTTP_STATUS.OK);
    assert.equal(ownerEdit.body.data.listing.price, 0);

    // Owner can deactivate; public GET hides it, owner GET still sees it
    const deactivate = await request(app)
      .patch(`/api/v1/listings/${id}/visibility`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ isActive: false });
    assert.equal(deactivate.status, HTTP_STATUS.OK);
    assert.equal(deactivate.body.data.listing.isActive, false);

    const publicView = await request(app).get(`/api/v1/listings/${id}`);
    assert.equal(publicView.status, HTTP_STATUS.NOT_FOUND);

    const otherView = await request(app)
      .get(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    assert.equal(otherView.status, HTTP_STATUS.NOT_FOUND);

    const ownerView = await request(app)
      .get(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    assert.equal(ownerView.status, HTTP_STATUS.OK);

    // Owner can soft delete
    const delRes = await request(app)
      .delete(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    assert.equal(delRes.status, HTTP_STATUS.OK);

    const afterDeleteOwnerView = await request(app)
      .get(`/api/v1/listings/${id}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    assert.equal(afterDeleteOwnerView.status, HTTP_STATUS.NOT_FOUND);
    assert.ok(store.listings[0].deletedAt instanceof Date);
  });

  it('validates status transitions, reservations, and prevents post-SOLD changes', async () => {
    const created = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Mechanical Keyboard',
        description: 'Compact 65% mechanical keyboard with brown switches.',
        category: 'Electronics',
        condition: 'Like New',
        listingType: 'SALE',
        price: 250000,
      });

    const id = created.body.data.listing._id;

    // Cannot reserve for self
    const selfReserve = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'RESERVED', reservedFor: String(seller._id) });
    assert.equal(selfReserve.status, HTTP_STATUS.BAD_REQUEST);

    // Reserve for buyer
    const reserve = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'RESERVED', reservedFor: String(otherUser._id) });
    assert.equal(reserve.status, HTTP_STATUS.OK);
    assert.equal(reserve.body.data.listing.status, 'RESERVED');
    assert.equal(reserve.body.data.listing.reservedFor, String(otherUser._id));

    // Release reservation
    const release = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'AVAILABLE' });
    assert.equal(release.status, HTTP_STATUS.OK);
    assert.equal(release.body.data.listing.status, 'AVAILABLE');
    assert.equal(release.body.data.listing.reservedFor, null);

    // Mark as SOLD
    const sold = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'SOLD' });
    assert.equal(sold.status, HTTP_STATUS.OK);
    assert.equal(sold.body.data.listing.status, 'SOLD');
    assert.equal(sold.body.data.listing.statusHistory.length, 4);

    // Cannot transition back from SOLD
    const reopen = await request(app)
      .patch(`/api/v1/listings/${id}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'AVAILABLE' });
    assert.equal(reopen.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('paginates discovery and excludes sold, inactive, and deleted listings', async () => {
    const items = [
      { title: 'Item 1 Book', category: 'Books', listingType: 'SALE', price: 10000 },
      { title: 'Item 2 Book', category: 'Books', listingType: 'SALE', price: 20000 },
      { title: 'Item 3 Lamp', category: 'Furniture', listingType: 'SALE', price: 30000 },
      { title: 'Item 4 Sold', category: 'Books', listingType: 'SALE', price: 40000 },
      { title: 'Item 5 Hidden', category: 'Books', listingType: 'FREE' },
    ];

    const createdIds = [];
    for (const item of items) {
      const res = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          ...item,
          description: 'Detailed item description for marketplace discovery test.',
          condition: 'Good',
        });
      createdIds.push(res.body.data.listing._id);
    }

    // Mark Item 4 SOLD and Item 5 inactive
    await request(app)
      .patch(`/api/v1/listings/${createdIds[3]}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'SOLD' });

    await request(app)
      .patch(`/api/v1/listings/${createdIds[4]}/visibility`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ isActive: false });

    const page1 = await request(app).get('/api/v1/listings?page=1&limit=2&sort=price_asc');
    assert.equal(page1.status, HTTP_STATUS.OK);
    assert.equal(page1.body.data.listings.length, 2);
    assert.equal(page1.body.meta.total, 3);
    assert.equal(page1.body.meta.totalPages, 2);
    assert.equal(page1.body.meta.hasNextPage, true);
    assert.equal(page1.body.data.listings[0].price, 10000);

    const booksOnly = await request(app).get('/api/v1/listings?category=Books');
    assert.equal(booksOnly.status, HTTP_STATUS.OK);
    assert.equal(booksOnly.body.data.listings.length, 2);

    // /mine shows all 5 non-deleted listings owned by seller (including SOLD and inactive)
    const mine = await request(app)
      .get('/api/v1/listings/mine')
      .set('Authorization', `Bearer ${sellerToken}`);
    assert.equal(mine.status, HTTP_STATUS.OK);
    assert.equal(mine.body.meta.total, 5);
  });
});
