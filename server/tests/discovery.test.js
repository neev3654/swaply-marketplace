process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_discovery_suite_12345';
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
  countDocuments: Listing.countDocuments,
};

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub))) return false;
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
      if (cond.$gte !== undefined || cond.$lte !== undefined) {
        if (typeof value !== 'number') return false;
        if (cond.$gte !== undefined && value < cond.$gte) return false;
        if (cond.$lte !== undefined && value > cond.$lte) return false;
        continue;
      }
    }

    if (String(value) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function createDiscoveryStore() {
  const users = [];
  const listings = [];

  const seller = new User({
    _id: new mongoose.Types.ObjectId(),
    name: 'Campus Seller',
    email: 'seller@campus.edu',
    password: 'Password123',
    college: 'NIT Trichy',
    isActive: true,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  users.push(seller);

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

  function populateListing(doc) {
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
    listings.push(doc);
    return doc;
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

  return { seller, listings };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.create = originalListingMethods.create;
  Listing.find = originalListingMethods.find;
  Listing.countDocuments = originalListingMethods.countDocuments;
});

describe('Marketplace Discovery, Search, Filtering & Sorting (Phase 09)', () => {
  let token;

  beforeEach(async () => {
    const store = createDiscoveryStore();
    token = signAccessToken(store.seller);

    const seedItems = [
      {
        title: 'Python Study Guide',
        description: 'Helpful notes for beginners learning Python.',
        category: 'Books',
        condition: 'Good',
        listingType: 'SALE',
        price: 20000,
      },
      {
        title: 'Casio Calculator',
        description: 'Includes Python reference card and protective cover.',
        category: 'Electronics',
        condition: 'Like New',
        listingType: 'SALE',
        price: 80000,
      },
      {
        title: 'Python Programming Textbook',
        description: 'Complete third edition Python manual for CS students.',
        category: 'Books',
        condition: 'Excellent',
        listingType: 'SALE',
        price: 45000,
      },
      {
        title: 'C++ Lab Manual',
        description: 'Free C++ workbook for first year students.',
        category: 'Books',
        condition: 'Fair',
        listingType: 'FREE',
      },
      {
        title: 'Wireless Mouse',
        description: 'Logitech silent mouse available for exchange.',
        category: 'Electronics',
        condition: 'Good',
        listingType: 'EXCHANGE',
        exchangePreference: 'USB-C hub or notebook',
      },
    ];

    for (const item of seedItems) {
      await request(app)
        .post('/api/v1/listings')
        .set('Authorization', `Bearer ${token}`)
        .send(item);
    }
  });

  it('searches by title and description and escapes regex metacharacters safely', async () => {
    const pythonRes = await request(app).get('/api/v1/listings?search=Python');
    assert.equal(pythonRes.status, HTTP_STATUS.OK);
    assert.equal(pythonRes.body.meta.total, 3);

    // Special regex characters like C++ should not throw 500
    const cppRes = await request(app).get(
      `/api/v1/listings?search=${encodeURIComponent('C++')}`
    );
    assert.equal(cppRes.status, HTTP_STATUS.OK);
    assert.equal(cppRes.body.meta.total, 1);
    assert.equal(cppRes.body.data.listings[0].title, 'C++ Lab Manual');
  });

  it('filters by category, condition, listingType, and price range', async () => {
    const priceFiltered = await request(app).get(
      '/api/v1/listings?minPrice=30000&maxPrice=90000'
    );
    assert.equal(priceFiltered.status, HTTP_STATUS.OK);
    // Should exclude FREE (0), EXCHANGE (null), and 20000
    assert.equal(priceFiltered.body.meta.total, 2);

    const combined = await request(app).get(
      '/api/v1/listings?category=Books&condition=Excellent&listingType=SALE'
    );
    assert.equal(combined.status, HTTP_STATUS.OK);
    assert.equal(combined.body.meta.total, 1);
    assert.equal(combined.body.data.listings[0].title, 'Python Programming Textbook');
  });

  it('rejects invalid price ranges where minPrice > maxPrice or negative', async () => {
    const invalidRange = await request(app).get(
      '/api/v1/listings?minPrice=50000&maxPrice=10000'
    );
    assert.equal(invalidRange.status, HTTP_STATUS.BAD_REQUEST);

    const negativePrice = await request(app).get('/api/v1/listings?minPrice=-100');
    assert.equal(negativePrice.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('supports newest, oldest, price_asc, price_desc, and search relevance sorting', async () => {
    const newest = await request(app).get('/api/v1/listings?sort=newest');
    assert.equal(newest.body.data.listings[0].title, 'Wireless Mouse');

    const oldest = await request(app).get('/api/v1/listings?sort=oldest');
    assert.equal(oldest.body.data.listings[0].title, 'Python Study Guide');

    const priceDesc = await request(app).get(
      '/api/v1/listings?listingType=SALE&sort=price_desc'
    );
    assert.equal(priceDesc.body.data.listings[0].price, 80000);

    const priceAsc = await request(app).get(
      '/api/v1/listings?listingType=SALE&sort=price_asc'
    );
    assert.equal(priceAsc.body.data.listings[0].price, 20000);

    // Relevance: "Python" title-prefix items should outrank description-only match ("Casio Calculator")
    const relevant = await request(app).get(
      '/api/v1/listings?search=Python&sort=relevance'
    );
    assert.equal(relevant.status, HTTP_STATUS.OK);
    assert.equal(relevant.body.data.listings.length, 3);
    assert.equal(relevant.body.data.listings[2].title, 'Casio Calculator');
  });

  it('paginates cleanly without duplicates and handles empty result sets', async () => {
    const p1 = await request(app).get('/api/v1/listings?page=1&limit=2&sort=newest');
    const p2 = await request(app).get('/api/v1/listings?page=2&limit=2&sort=newest');

    assert.equal(p1.body.data.listings.length, 2);
    assert.equal(p2.body.data.listings.length, 2);

    const p1Ids = new Set(p1.body.data.listings.map((l) => l._id));
    for (const item of p2.body.data.listings) {
      assert.equal(p1Ids.has(item._id), false);
    }

    const emptyRes = await request(app).get('/api/v1/listings?search=NonExistentXYZ');
    assert.equal(emptyRes.status, HTTP_STATUS.OK);
    assert.equal(emptyRes.body.data.listings.length, 0);
    assert.equal(emptyRes.body.meta.total, 0);
  });
});
