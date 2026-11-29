process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_e2e_suite_123456';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const Favorite = require('../src/models/Favorite');
const Enquiry = require('../src/models/Enquiry');
const Notification = require('../src/models/Notification');
const { cloudinary } = require('../src/config/cloudinary');
const HTTP_STATUS = require('../src/constants/httpStatus');

const VALID_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

const origUser = {
  findOne: User.findOne,
  findById: User.findById,
  create: User.create,
};
const origListing = {
  create: Listing.create,
  find: Listing.find,
  findOne: Listing.findOne,
  findOneAndUpdate: Listing.findOneAndUpdate,
  countDocuments: Listing.countDocuments,
};
const origFav = {
  create: Favorite.create,
  find: Favorite.find,
  findOne: Favorite.findOne,
  findOneAndDelete: Favorite.findOneAndDelete,
  countDocuments: Favorite.countDocuments,
};
const origEnq = {
  create: Enquiry.create,
  find: Enquiry.find,
  findOne: Enquiry.findOne,
  findById: Enquiry.findById,
  findOneAndUpdate: Enquiry.findOneAndUpdate,
  updateMany: Enquiry.updateMany,
  countDocuments: Enquiry.countDocuments,
};
const origNotif = {
  create: Notification.create,
  find: Notification.find,
  findById: Notification.findById,
  countDocuments: Notification.countDocuments,
  updateMany: Notification.updateMany,
};
const origCloudinary = {
  upload_stream: cloudinary.uploader.upload_stream,
  destroy: cloudinary.uploader.destroy,
};

function matches(doc, filter = {}) {
  for (const [k, cond] of Object.entries(filter)) {
    if (k === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matches(doc, sub))) return false;
      continue;
    }
    const v = doc[k];
    if (cond === null) {
      if (v !== null && v !== undefined) return false;
      continue;
    }
    if (cond instanceof RegExp) {
      if (!cond.test(String(v || ''))) return false;
      continue;
    }
    if (cond && typeof cond === 'object' && !mongoose.isValidObjectId(cond) && !(cond instanceof Date)) {
      if (Array.isArray(cond.$in)) {
        if (!cond.$in.includes(v)) return false;
        continue;
      }
      if (cond.$ne !== undefined) {
        if (String(v) === String(cond.$ne)) return false;
        continue;
      }
      if (cond.$gte !== undefined || cond.$lte !== undefined) {
        if (typeof v !== 'number') return false;
        if (cond.$gte !== undefined && v < cond.$gte) return false;
        if (cond.$lte !== undefined && v > cond.$lte) return false;
        continue;
      }
    }
    if (String(v) !== String(cond)) return false;
  }
  return true;
}

function createE2EStore() {
  const users = [];
  const listings = [];
  const favorites = [];
  const enquiries = [];
  const notifications = [];

  User.findOne = (filter) => {
    const email = filter?.email ? String(filter.email).toLowerCase() : null;
    const found = users.find((u) => (email ? u.email === email : false)) || null;
    return {
      select() { return Promise.resolve(found); },
      then(res, rej) { return Promise.resolve(found).then(res, rej); },
    };
  };

  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return {
      select() { return Promise.resolve(found); },
      then(res, rej) { return Promise.resolve(found).then(res, rej); },
    };
  };

  User.create = async (payload) => {
    const doc = new User(payload);
    await doc.validate();
    doc.password = await bcrypt.hash(doc.password, 4);
    doc.unmarkModified('password');
    doc.createdAt = new Date();
    doc.updatedAt = new Date();
    doc.isNew = false;
    doc.save = async () => {
      await doc.validate();
      doc.updatedAt = new Date();
      return doc;
    };
    users.push(doc);
    return doc;
  };

  function unpopListing(doc) {
    if (doc?.seller?._id) {
      Object.defineProperty(doc, 'seller', {
        value: doc.seller._id,
        configurable: true,
        writable: true,
        enumerable: true,
      });
    }
    return doc;
  }

  function popListing(doc) {
    if (!doc) return null;
    const sid = doc.seller?._id || doc.seller;
    const sObj = users.find((u) => String(u._id) === String(sid)) || doc.seller;
    Object.defineProperty(doc, 'seller', {
      value: sObj,
      configurable: true,
      writable: true,
      enumerable: true,
    });
    return doc;
  }

  Listing.create = async (payload) => {
    const doc = new Listing(payload);
    await doc.validate();
    doc.createdAt = new Date(Date.now() + listings.length * 100);
    doc.updatedAt = doc.createdAt;
    doc.isNew = false;
    doc.populate = async () => popListing(doc);
    doc.save = async () => {
      unpopListing(doc);
      await doc.validate();
      doc.updatedAt = new Date();
      return doc;
    };
    listings.push(doc);
    return doc;
  };

  Listing.findOne = (filter) => {
    const found = listings.find((l) => {
      unpopListing(l);
      return matches(l.toObject(), filter);
    }) || null;
    return {
      populate() { return Promise.resolve(found ? popListing(found) : null); },
      then(res, rej) { return Promise.resolve(unpopListing(found)).then(res, rej); },
    };
  };

  Listing.findOneAndUpdate = async (filter, update) => {
    const found = listings.find((l) => {
      unpopListing(l);
      return matches(l.toObject(), filter);
    });
    if (!found) return null;
    if (update.$set) Object.assign(found, update.$set);
    if (update.$push?.statusHistory) found.statusHistory.push(update.$push.statusHistory);
    found.updatedAt = new Date();
    return found;
  };

  Listing.countDocuments = async (filter) =>
    listings.filter((l) => {
      unpopListing(l);
      return matches(l.toObject(), filter);
    }).length;

  Listing.find = (filter) => {
    let resList = listings.filter((l) => {
      unpopListing(l);
      return matches(l.toObject(), filter);
    });
    const chain = {
      sort(sortObj) {
        const entries = Object.entries(sortObj || {});
        resList = [...resList].sort((a, b) => {
          for (const [f, d] of entries) {
            const av = a[f] ?? -1;
            const bv = b[f] ?? -1;
            if (av < bv) return d === 1 ? -1 : 1;
            if (av > bv) return d === 1 ? 1 : -1;
          }
          return 0;
        });
        return chain;
      },
      skip(n) { resList = resList.slice(n); return chain; },
      limit(n) { resList = resList.slice(0, n); return chain; },
      populate() { return Promise.resolve(resList.map(popListing)); },
    };
    return chain;
  };

  Favorite.findOne = async (f) =>
    favorites.find((x) => String(x.user) === String(f.user) && String(x.listing) === String(f.listing)) || null;
  Favorite.create = async (p) => {
    const doc = new Favorite(p);
    doc.createdAt = new Date();
    favorites.push(doc);
    return doc;
  };
  Favorite.findOneAndDelete = async (f) => {
    const i = favorites.findIndex((x) => String(x.user) === String(f.user) && String(x.listing) === String(f.listing));
    return i === -1 ? null : favorites.splice(i, 1)[0];
  };
  Favorite.countDocuments = async (f) =>
    favorites.filter((x) => String(x.user) === String(f.user)).length;
  Favorite.find = (f) => {
    const resList = favorites.filter((x) => String(x.user) === String(f.user));
    const chain = {
      sort() { return chain; },
      skip() { return chain; },
      limit() { return chain; },
      populate() {
        return Promise.resolve(
          resList.map((fav) => {
            const l = listings.find((x) => String(x._id) === String(fav.listing));
            return {
              _id: fav._id,
              user: fav.user,
              snapshot: fav.snapshot,
              createdAt: fav.createdAt,
              listing: l ? popListing(l) : null,
            };
          })
        );
      },
    };
    return chain;
  };

  function unpopEnq(doc) {
    for (const k of ['buyer', 'seller', 'listing']) {
      if (doc?.[k]?._id) {
        Object.defineProperty(doc, k, { value: doc[k]._id, configurable: true, writable: true, enumerable: true });
      }
    }
    return doc;
  }

  function popEnq(doc) {
    if (!doc) return null;
    const b = users.find((u) => String(u._id) === String(doc.buyer?._id || doc.buyer));
    const s = users.find((u) => String(u._id) === String(doc.seller?._id || doc.seller));
    const l = listings.find((x) => String(x._id) === String(doc.listing?._id || doc.listing));
    if (b) Object.defineProperty(doc, 'buyer', { value: b, configurable: true, writable: true, enumerable: true });
    if (s) Object.defineProperty(doc, 'seller', { value: s, configurable: true, writable: true, enumerable: true });
    if (l) Object.defineProperty(doc, 'listing', { value: l, configurable: true, writable: true, enumerable: true });
    return doc;
  }

  Enquiry.create = async (p) => {
    const doc = new Enquiry(p);
    await doc.validate();
    doc.createdAt = new Date();
    doc.updatedAt = doc.createdAt;
    doc.populate = async () => popEnq(doc);
    enquiries.push(doc);
    return doc;
  };
  Enquiry.findOne = async (f) =>
    enquiries.find((e) => { unpopEnq(e); return matches(e.toObject(), f); }) || null;
  Enquiry.findById = (id) => {
    const found = enquiries.find((e) => String(e._id) === String(id)) || null;
    return {
      populate() { return Promise.resolve(found ? popEnq(found) : null); },
      then(res, rej) { return Promise.resolve(unpopEnq(found)).then(res, rej); },
    };
  };
  Enquiry.findOneAndUpdate = async (f, u) => {
    const found = enquiries.find((e) => { unpopEnq(e); return matches(e.toObject(), f); });
    if (!found) return null;
    if (u.$set) Object.assign(found, u.$set);
    found.populate = async () => popEnq(found);
    return found;
  };
  const enqUpdateMany = async (f, u) => {
    let count = 0;
    for (const e of enquiries) {
      unpopEnq(e);
      if (matches(e.toObject(), f)) {
        if (u.$set) Object.assign(e, u.$set);
        count += 1;
      }
    }
    return { modifiedCount: count };
  };
  enqUpdateMany.isTestStub = true;
  Enquiry.updateMany = enqUpdateMany;
  Enquiry.countDocuments = async (f) =>
    enquiries.filter((e) => { unpopEnq(e); return matches(e.toObject(), f); }).length;
  Enquiry.find = (f) => {
    const resList = enquiries.filter((e) => { unpopEnq(e); return matches(e.toObject(), f); });
    const chain = {
      sort() { return chain; },
      skip() { return chain; },
      limit() { return chain; },
      populate() { return Promise.resolve(resList.map(popEnq)); },
    };
    return chain;
  };

  Notification.create = async (p) => {
    const doc = new Notification(p);
    doc.createdAt = new Date();
    doc.updatedAt = doc.createdAt;
    doc.save = async () => doc;
    notifications.push(doc);
    return doc;
  };
  Notification.findById = async (id) =>
    notifications.find((n) => String(n._id) === String(id)) || null;
  Notification.countDocuments = async (f) =>
    notifications.filter((n) => matches(n, f)).length;
  Notification.find = (f) => {
    const resList = notifications.filter((n) => matches(n, f));
    const chain = {
      sort() { return chain; },
      skip() { return chain; },
      limit() { return Promise.resolve(resList); },
    };
    return chain;
  };
  Notification.updateMany = async (f, u) => {
    let count = 0;
    for (const n of notifications) {
      if (matches(n, f)) {
        if (u.$set) Object.assign(n, u.$set);
        count += 1;
      }
    }
    return { modifiedCount: count };
  };

  let imgIdx = 0;
  cloudinary.uploader.upload_stream = (_o, cb) => ({
    end() {
      imgIdx += 1;
      return cb(null, {
        secure_url: `https://res.cloudinary.com/demo/image/upload/e2e_${imgIdx}.jpg`,
        public_id: `swaply/listings/e2e_${imgIdx}`,
        width: 1000,
        height: 800,
      });
    },
  });
  cloudinary.uploader.destroy = async () => ({ result: 'ok' });
}

afterEach(() => {
  Object.assign(User, origUser);
  Object.assign(Listing, origListing);
  Object.assign(Favorite, origFav);
  Object.assign(Enquiry, origEnq);
  Object.assign(Notification, origNotif);
  Object.assign(cloudinary.uploader, origCloudinary);
});

describe('Full Two-Account End-to-End Marketplace Workflow (Phase 16)', () => {
  beforeEach(() => {
    createE2EStore();
  });

  it('executes complete User A & User B lifecycle across SALE, FREE, and EXCHANGE listings', async () => {
    // 1. User A registers & logs in
    const regA = await request(app).post('/api/v1/auth/register').send({
      name: 'User A',
      email: 'usera@campus.edu',
      password: 'Password123',
      college: 'IIT Bombay',
    });
    assert.equal(regA.status, HTTP_STATUS.CREATED);
    const tokenA = regA.body.data.token;

    // 2. User B registers & logs in
    const regB = await request(app).post('/api/v1/auth/register').send({
      name: 'User B',
      email: 'userb@campus.edu',
      password: 'Password123',
      college: 'IIT Bombay',
    });
    assert.equal(regB.status, HTTP_STATUS.CREATED);
    const tokenB = regB.body.data.token;

    // 3. User A publishes SALE (with image), FREE, and EXCHANGE listings
    const saleRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('title', 'Casio Graphing Calculator')
      .field('description', 'Like new graphing calculator for engineering.')
      .field('category', 'Electronics')
      .field('condition', 'Like New')
      .field('listingType', 'SALE')
      .field('price', '450000')
      .attach('images', VALID_JPEG_BUFFER, { filename: 'calc.jpg', contentType: 'image/jpeg' });
    assert.equal(saleRes.status, HTTP_STATUS.CREATED);
    const saleId = saleRes.body.data.listing._id;

    const freeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Engineering Notes Bundle',
        description: 'Free printed notes for first-year courses.',
        category: 'Books',
        condition: 'Good',
        listingType: 'FREE',
      });
    assert.equal(freeRes.status, HTTP_STATUS.CREATED);

    const exchRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'USB-C Hub',
        description: '7-in-1 USB-C hub for MacBook and Windows laptops.',
        category: 'Electronics',
        condition: 'Excellent',
        listingType: 'EXCHANGE',
        exchangePreference: 'Wireless mouse',
      });
    assert.equal(exchRes.status, HTTP_STATUS.CREATED);

    // 4. User B discovers, searches, filters, views details, and saves favorite
    const searchRes = await request(app).get(
      '/api/v1/listings?search=Casio&category=Electronics&minPrice=100000'
    );
    assert.equal(searchRes.status, HTTP_STATUS.OK);
    assert.equal(searchRes.body.data.listings.length, 1);

    const favRes = await request(app)
      .post(`/api/v1/favorites/${saleId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(favRes.status, HTTP_STATUS.CREATED);

    // 5. User B submits OFFER on SALE listing
    const offerRes = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        listingId: saleId,
        enquiryType: 'OFFER',
        message: 'Can pick up near hostel 4 for 4200.',
        offerPrice: 420000,
      });
    assert.equal(offerRes.status, HTTP_STATUS.CREATED);
    const offerId = offerRes.body.data.enquiry._id;

    // 6. User A checks notifications, dashboard stats, and accepts OFFER -> reserves listing
    const notifA = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(notifA.body.data.unreadCount, 1);

    const acceptRes = await request(app)
      .patch(`/api/v1/enquiries/${offerId}/respond`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ action: 'ACCEPT', sellerResponse: 'Meet at 5pm.' });
    assert.equal(acceptRes.status, HTTP_STATUS.OK);
    assert.equal(acceptRes.body.data.enquiry.status, 'ACCEPTED');

    // 7. User B receives acceptance + reservation notifications
    const notifB = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(notifB.status, HTTP_STATUS.OK);
    assert.equal(notifB.body.data.notifications.length, 2);

    // 8. User A marks listing SOLD; User B's favorite reflects SOLD; dashboard reflects SOLD
    const soldRes = await request(app)
      .patch(`/api/v1/listings/${saleId}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'SOLD' });
    assert.equal(soldRes.status, HTTP_STATUS.OK);

    const favsB = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(favsB.body.data.favorites[0].availabilityState, 'SOLD');

    const statsA = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(statsA.body.data.stats.totalListings, 3);
    assert.equal(statsA.body.data.stats.soldListings, 1);
    assert.equal(statsA.body.data.stats.activeAvailableListings, 2);
  });
});
