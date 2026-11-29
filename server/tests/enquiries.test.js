process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_enquiry_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const Enquiry = require('../src/models/Enquiry');
const Notification = require('../src/models/Notification');
const { signAccessToken } = require('../src/utils/jwt');
const HTTP_STATUS = require('../src/constants/httpStatus');

const originalUserFindById = User.findById;
const originalListingMethods = {
  create: Listing.create,
  findOne: Listing.findOne,
  findOneAndUpdate: Listing.findOneAndUpdate,
};
const originalEnquiryMethods = {
  create: Enquiry.create,
  find: Enquiry.find,
  findOne: Enquiry.findOne,
  findById: Enquiry.findById,
  findOneAndUpdate: Enquiry.findOneAndUpdate,
  updateMany: Enquiry.updateMany,
  countDocuments: Enquiry.countDocuments,
};
const originalNotificationCreate = Notification.create;

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    const value = doc[key];
    if (cond === null) {
      if (value !== null && value !== undefined) return false;
      continue;
    }
    if (String(value) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function createEnquiryStore() {
  const users = [];
  const listings = [];
  const enquiries = [];
  const notifications = [];

  function makeUser(name = 'Student') {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name,
      email: `user-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: 'IIT Kanpur',
      isActive: true,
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

  function unpopulateListingSeller(doc) {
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
    doc.createdAt = new Date();
    doc.updatedAt = new Date();
    doc.isNew = false;
    doc.populate = async () => populateListing(doc);
    doc.save = async () => {
      unpopulateListingSeller(doc);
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
        return Promise.resolve(unpopulateListingSeller(found)).then(resolve, reject);
      },
    };
  };

  Listing.findOneAndUpdate = async (filter, update) => {
    const found = listings.find((item) => {
      const normalized = {
        ...item.toObject(),
        seller: item.seller?._id ? item.seller._id : item.seller,
      };
      return matchesFilter(normalized, filter);
    });
    if (!found) return null;

    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        found[k] = v;
      }
    }
    if (update.$push?.statusHistory) {
      found.statusHistory.push(update.$push.statusHistory);
    }
    found.updatedAt = new Date();
    return found;
  };

  function populateEnquiry(doc) {
    if (!doc) return null;
    const buyerId = doc.buyer?._id ? doc.buyer._id : doc.buyer;
    const sellerId = doc.seller?._id ? doc.seller._id : doc.seller;
    const listingId = doc.listing?._id ? doc.listing._id : doc.listing;

    const buyerObj = users.find((u) => String(u._id) === String(buyerId)) || doc.buyer;
    const sellerObj = users.find((u) => String(u._id) === String(sellerId)) || doc.seller;
    const listingObj =
      listings.find((l) => String(l._id) === String(listingId)) || doc.listing;

    Object.defineProperty(doc, 'buyer', {
      value: buyerObj,
      configurable: true,
      writable: true,
      enumerable: true,
    });
    Object.defineProperty(doc, 'seller', {
      value: sellerObj,
      configurable: true,
      writable: true,
      enumerable: true,
    });
    Object.defineProperty(doc, 'listing', {
      value: listingObj,
      configurable: true,
      writable: true,
      enumerable: true,
    });
    return doc;
  }

  function unpopulateEnquiry(doc) {
    if (!doc) return null;
    for (const field of ['buyer', 'seller', 'listing']) {
      if (doc[field] && typeof doc[field] === 'object' && doc[field]._id) {
        Object.defineProperty(doc, field, {
          value: doc[field]._id,
          configurable: true,
          writable: true,
          enumerable: true,
        });
      }
    }
    return doc;
  }

  Enquiry.create = async (payload) => {
    const dup = enquiries.find(
      (e) =>
        e.status === 'PENDING' &&
        String(e.buyer?._id || e.buyer) === String(payload.buyer) &&
        String(e.listing?._id || e.listing) === String(payload.listing) &&
        e.enquiryType === payload.enquiryType
    );
    if (dup) {
      const err = new Error('E11000 duplicate pending enquiry');
      err.code = 11000;
      throw err;
    }

    const doc = new Enquiry(payload);
    await doc.validate();
    const ts = new Date(Date.now() + enquiries.length * 100);
    doc.createdAt = ts;
    doc.updatedAt = ts;
    doc.isNew = false;
    doc.populate = async () => populateEnquiry(doc);
    enquiries.push(doc);
    return doc;
  };

  Enquiry.findOne = async (filter) => {
    const found = enquiries.find((item) => {
      unpopulateEnquiry(item);
      return matchesFilter(item.toObject(), filter);
    });
    return found || null;
  };

  Enquiry.findById = (id) => {
    const found = enquiries.find((e) => String(e._id) === String(id)) || null;
    return {
      populate() {
        return Promise.resolve(found ? populateEnquiry(found) : null);
      },
      then(resolve, reject) {
        return Promise.resolve(unpopulateEnquiry(found)).then(resolve, reject);
      },
    };
  };

  Enquiry.findOneAndUpdate = async (filter, update) => {
    const found = enquiries.find((item) => {
      unpopulateEnquiry(item);
      return matchesFilter(item.toObject(), filter);
    });
    if (!found) return null;

    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        found[k] = v;
      }
    }
    found.updatedAt = new Date();
    found.populate = async () => populateEnquiry(found);
    return found;
  };

  const updateManyStub = async (filter, update) => {
    let modified = 0;
    for (const item of enquiries) {
      unpopulateEnquiry(item);
      if (matchesFilter(item.toObject(), filter)) {
        if (update.$set) {
          for (const [k, v] of Object.entries(update.$set)) {
            item[k] = v;
          }
        }
        modified += 1;
      }
    }
    return { modifiedCount: modified };
  };
  updateManyStub.isTestStub = true;
  Enquiry.updateMany = updateManyStub;

  Enquiry.countDocuments = async (filter) =>
    enquiries.filter((item) => {
      unpopulateEnquiry(item);
      return matchesFilter(item.toObject(), filter);
    }).length;

  Enquiry.find = (filter) => {
    let results = enquiries.filter((item) => {
      unpopulateEnquiry(item);
      return matchesFilter(item.toObject(), filter);
    });

    const chain = {
      sort() {
        results = [...results].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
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
        return Promise.resolve(results.map((doc) => populateEnquiry(doc)));
      },
    };
    return chain;
  };

  Notification.create = async (payload) => {
    if (
      payload.eventKey &&
      notifications.some((n) => n.eventKey === payload.eventKey)
    ) {
      const err = new Error('E11000 duplicate eventKey');
      err.code = 11000;
      throw err;
    }
    const doc = new Notification(payload);
    notifications.push(doc);
    return doc;
  };

  return { users, listings, enquiries, notifications, makeUser };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.create = originalListingMethods.create;
  Listing.findOne = originalListingMethods.findOne;
  Listing.findOneAndUpdate = originalListingMethods.findOneAndUpdate;
  Enquiry.create = originalEnquiryMethods.create;
  Enquiry.find = originalEnquiryMethods.find;
  Enquiry.findOne = originalEnquiryMethods.findOne;
  Enquiry.findById = originalEnquiryMethods.findById;
  Enquiry.findOneAndUpdate = originalEnquiryMethods.findOneAndUpdate;
  Enquiry.updateMany = originalEnquiryMethods.updateMany;
  Enquiry.countDocuments = originalEnquiryMethods.countDocuments;
  Notification.create = originalNotificationCreate;
});

describe('Enquiries, Offers & Reservation Backend (Phase 12)', () => {
  let store;
  let seller;
  let buyerA;
  let buyerB;
  let sellerToken;
  let buyerAToken;
  let buyerBToken;

  beforeEach(() => {
    store = createEnquiryStore();
    seller = store.makeUser('Seller');
    buyerA = store.makeUser('Buyer A');
    buyerB = store.makeUser('Buyer B');
    sellerToken = signAccessToken(seller);
    buyerAToken = signAccessToken(buyerA);
    buyerBToken = signAccessToken(buyerB);
  });

  it('supports GENERAL enquiries without reserving and enforces type-listing compatibility', async () => {
    const saleRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Physics Textbook',
        description: 'Clean HC Verma physics textbook.',
        category: 'Books',
        condition: 'Like New',
        listingType: 'SALE',
        price: 35000,
      });
    const saleId = saleRes.body.data.listing._id;

    // Self-enquiry blocked
    const selfEnq = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'GENERAL',
        message: 'Is this still available?',
      });
    assert.equal(selfEnq.status, HTTP_STATUS.BAD_REQUEST);

    // FREE_REQUEST rejected on SALE listing
    const wrongType = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'FREE_REQUEST',
        message: 'Can I have this for free?',
      });
    assert.equal(wrongType.status, HTTP_STATUS.BAD_REQUEST);

    // Multiple GENERAL enquiries from different buyers can be accepted without reserving
    const g1 = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'GENERAL',
        message: 'Are all chapters intact without missing pages?',
      });
    assert.equal(g1.status, HTTP_STATUS.CREATED);

    // Duplicate PENDING GENERAL from buyerA blocked
    const dupG1 = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'GENERAL',
        message: 'Sending duplicate pending general question.',
      });
    assert.equal(dupG1.status, HTTP_STATUS.CONFLICT);

    const g2 = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerBToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'GENERAL',
        message: 'Can we meet near the library tomorrow?',
      });
    assert.equal(g2.status, HTTP_STATUS.CREATED);

    const resp1 = await request(app)
      .patch(`/api/v1/enquiries/${g1.body.data.enquiry._id}/respond`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ action: 'ACCEPT', sellerResponse: 'Yes, all pages are intact!' });
    assert.equal(resp1.status, HTTP_STATUS.OK);

    const resp2 = await request(app)
      .patch(`/api/v1/enquiries/${g2.body.data.enquiry._id}/respond`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ action: 'ACCEPT', sellerResponse: 'Sure, library at 4pm works.' });
    assert.equal(resp2.status, HTTP_STATUS.OK);

    // Listing remains AVAILABLE after GENERAL acceptances
    const listingCheck = await request(app).get(`/api/v1/listings/${saleId}`);
    assert.equal(listingCheck.body.data.listing.status, 'AVAILABLE');
  });

  it('prevents two simultaneous OFFER accepts from double-reserving and supports reservation release via cancel', async () => {
    const saleRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Mechanical Keyboard',
        description: 'Keychron K2 wireless mechanical keyboard.',
        category: 'Electronics',
        condition: 'Excellent',
        listingType: 'SALE',
        price: 450000,
      });
    const saleId = saleRes.body.data.listing._id;

    const offerA = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'OFFER',
        message: 'I can pick it up today for 4200.',
        offerPrice: 420000,
      });
    const offerB = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerBToken}`)
      .send({
        listingId: saleId,
        enquiryType: 'OFFER',
        message: 'Offering full price 4500.',
        offerPrice: 450000,
      });

    // Simulate simultaneous accept requests for Offer A and Offer B
    const [resA, resB] = await Promise.all([
      request(app)
        .patch(`/api/v1/enquiries/${offerA.body.data.enquiry._id}/respond`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ action: 'ACCEPT', sellerResponse: 'Deal!' }),
      request(app)
        .patch(`/api/v1/enquiries/${offerB.body.data.enquiry._id}/respond`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ action: 'ACCEPT', sellerResponse: 'Deal!' }),
    ]);

    const statuses = [resA.status, resB.status].sort((x, y) => x - y);
    assert.deepEqual(statuses, [HTTP_STATUS.OK, HTTP_STATUS.CONFLICT]);

    const winningId =
      resA.status === HTTP_STATUS.OK
        ? offerA.body.data.enquiry._id
        : offerB.body.data.enquiry._id;
    const winnerToken = resA.status === HTTP_STATUS.OK ? buyerAToken : buyerBToken;

    // Buyer cancels accepted offer -> atomically releases listing reservation
    const cancelRes = await request(app)
      .patch(`/api/v1/enquiries/${winningId}/cancel`)
      .set('Authorization', `Bearer ${winnerToken}`);
    assert.equal(cancelRes.status, HTTP_STATUS.OK);
    assert.equal(cancelRes.body.data.enquiry.status, 'CANCELLED');

    const afterCancelListing = await request(app).get(`/api/v1/listings/${saleId}`);
    assert.equal(afterCancelListing.body.data.listing.status, 'AVAILABLE');
    assert.equal(afterCancelListing.body.data.listing.reservedFor, null);
  });

  it('handles FREE_REQUEST, EXCHANGE_PROPOSAL, authorization, SOLD auto-rejection, and deletion history', async () => {
    const freeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Desk Organizer',
        description: 'Free plastic desk organizer.',
        category: 'Stationery',
        condition: 'Good',
        listingType: 'FREE',
      });
    const freeId = freeRes.body.data.listing._id;

    const exchangeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Drawing Board',
        description: 'A2 engineering drawing board.',
        category: 'Stationery',
        condition: 'Good',
        listingType: 'EXCHANGE',
        exchangePreference: 'Scientific calculator',
      });
    const exchangeId = exchangeRes.body.data.listing._id;

    const freeReq = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: freeId,
        enquiryType: 'FREE_REQUEST',
        message: 'Would love to pick this up for my hostel desk.',
      });
    assert.equal(freeReq.status, HTTP_STATUS.CREATED);

    const exchReq = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({
        listingId: exchangeId,
        enquiryType: 'EXCHANGE_PROPOSAL',
        message: 'I have a Casio fx-991ES Plus to trade.',
        exchangeProposal: 'Casio fx-991ES Plus',
      });
    assert.equal(exchReq.status, HTTP_STATUS.CREATED);

    // Third party cannot view or respond or cancel
    const forbiddenView = await request(app)
      .get(`/api/v1/enquiries/${freeReq.body.data.enquiry._id}`)
      .set('Authorization', `Bearer ${buyerBToken}`);
    assert.equal(forbiddenView.status, HTTP_STATUS.FORBIDDEN);

    const forbiddenRespond = await request(app)
      .patch(`/api/v1/enquiries/${freeReq.body.data.enquiry._id}/respond`)
      .set('Authorization', `Bearer ${buyerAToken}`)
      .send({ action: 'ACCEPT' });
    assert.equal(forbiddenRespond.status, HTTP_STATUS.FORBIDDEN);

    // Marking listing SOLD auto-rejects remaining PENDING enquiries
    await request(app)
      .patch(`/api/v1/listings/${freeId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'SOLD' });

    const afterSoldEnq = await request(app)
      .get(`/api/v1/enquiries/${freeReq.body.data.enquiry._id}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(afterSoldEnq.body.data.enquiry.status, 'REJECTED');

    // Soft-deleting exchange listing preserves enquiry snapshot history
    await request(app)
      .delete(`/api/v1/listings/${exchangeId}`)
      .set('Authorization', `Bearer ${sellerToken}`);

    const sentHistory = await request(app)
      .get('/api/v1/enquiries/sent')
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(sentHistory.status, HTTP_STATUS.OK);
    assert.equal(sentHistory.body.data.enquiries.length, 2);

    const deletedListingEnq = sentHistory.body.data.enquiries.find(
      (e) => e.listingId === exchangeId
    );
    assert.equal(deletedListingEnq.listing, null);
    assert.equal(deletedListingEnq.listingSnapshot.title, 'Drawing Board');
    assert.ok(store.notifications.length >= 2);
  });
});
