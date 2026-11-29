process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_favorites_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const Favorite = require('../src/models/Favorite');
const { signAccessToken } = require('../src/utils/jwt');
const HTTP_STATUS = require('../src/constants/httpStatus');

const originalUserFindById = User.findById;
const originalListingMethods = {
  create: Listing.create,
  findOne: Listing.findOne,
};
const originalFavoriteMethods = {
  create: Favorite.create,
  find: Favorite.find,
  findOne: Favorite.findOne,
  findOneAndDelete: Favorite.findOneAndDelete,
  countDocuments: Favorite.countDocuments,
};

function createFavoritesStore() {
  const users = [];
  const listings = [];
  const favorites = [];

  function makeUser(name = 'Student') {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name,
      email: `user-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: 'IIT Madras',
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
    doc.createdAt = new Date();
    doc.updatedAt = new Date();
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
      listings.find(
        (item) =>
          String(item._id) === String(filter._id) &&
          (filter.deletedAt === null ? item.deletedAt === null : true)
      ) || null;
    return {
      populate() {
        return Promise.resolve(found ? populateListing(found) : null);
      },
      then(resolve, reject) {
        return Promise.resolve(unpopulateSeller(found)).then(resolve, reject);
      },
    };
  };

  Favorite.findOne = async (filter) =>
    favorites.find(
      (f) =>
        String(f.user) === String(filter.user) &&
        String(f.listing) === String(filter.listing)
    ) || null;

  Favorite.create = async (payload) => {
    const dup = favorites.find(
      (f) =>
        String(f.user) === String(payload.user) &&
        String(f.listing) === String(payload.listing)
    );
    if (dup) {
      const err = new Error('E11000 duplicate key');
      err.code = 11000;
      throw err;
    }

    const doc = new Favorite(payload);
    await doc.validate();
    doc.createdAt = new Date(Date.now() + favorites.length * 100);
    doc.isNew = false;
    favorites.push(doc);
    return doc;
  };

  Favorite.findOneAndDelete = async (filter) => {
    const idx = favorites.findIndex(
      (f) =>
        String(f.user) === String(filter.user) &&
        String(f.listing) === String(filter.listing)
    );
    if (idx === -1) return null;
    const [removed] = favorites.splice(idx, 1);
    return removed;
  };

  Favorite.countDocuments = async (filter) =>
    favorites.filter((f) => String(f.user) === String(filter.user)).length;

  Favorite.find = (filter) => {
    let results = favorites.filter((f) => String(f.user) === String(filter.user));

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
        const populated = results.map((fav) => {
          const listingObj = listings.find(
            (l) => String(l._id) === String(fav.listing?._id || fav.listing)
          );
          const clone = {
            _id: fav._id,
            user: fav.user,
            snapshot: fav.snapshot,
            createdAt: fav.createdAt,
            listing: listingObj ? populateListing(listingObj) : null,
          };
          return clone;
        });
        return Promise.resolve(populated);
      },
    };
    return chain;
  };

  return { users, listings, favorites, makeUser };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.create = originalListingMethods.create;
  Listing.findOne = originalListingMethods.findOne;
  Favorite.create = originalFavoriteMethods.create;
  Favorite.find = originalFavoriteMethods.find;
  Favorite.findOne = originalFavoriteMethods.findOne;
  Favorite.findOneAndDelete = originalFavoriteMethods.findOneAndDelete;
  Favorite.countDocuments = originalFavoriteMethods.countDocuments;
});

describe('Favorites & Saved Listings API (Phase 11)', () => {
  let store;
  let seller;
  let buyerA;
  let buyerB;
  let sellerToken;
  let buyerAToken;
  let buyerBToken;

  beforeEach(() => {
    store = createFavoritesStore();
    seller = store.makeUser('Seller');
    buyerA = store.makeUser('Buyer A');
    buyerB = store.makeUser('Buyer B');
    sellerToken = signAccessToken(seller);
    buyerAToken = signAccessToken(buyerA);
    buyerBToken = signAccessToken(buyerB);
  });

  it('requires auth, saves idempotently, isolates accounts, and removes idempotently', async () => {
    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Study Monitor',
        description: '24 inch IPS monitor in great working condition.',
        category: 'Electronics',
        condition: 'Like New',
        listingType: 'SALE',
        price: 450000,
      });

    const listingId = listingRes.body.data.listing._id;

    // Unauthenticated rejected
    const unauth = await request(app).get('/api/v1/favorites');
    assert.equal(unauth.status, HTTP_STATUS.UNAUTHORIZED);

    // Save once -> 201
    const save1 = await request(app)
      .post(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(save1.status, HTTP_STATUS.CREATED);
    assert.equal(save1.body.data.favorite.listingId, listingId);

    // Duplicate save -> idempotent 200
    const save2 = await request(app)
      .post(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(save2.status, HTTP_STATUS.OK);

    // Buyer B does not see Buyer A's favorites
    const buyerBFavs = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${buyerBToken}`);
    assert.equal(buyerBFavs.status, HTTP_STATUS.OK);
    assert.equal(buyerBFavs.body.data.favorites.length, 0);

    // Buyer A sees 1 favorite
    const buyerAFavs = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(buyerAFavs.status, HTTP_STATUS.OK);
    assert.equal(buyerAFavs.body.data.favorites.length, 1);
    assert.equal(buyerAFavs.body.data.favorites[0].availabilityState, 'AVAILABLE');

    // Remove twice -> both 200
    const del1 = await request(app)
      .delete(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(del1.status, HTTP_STATUS.OK);
    assert.equal(del1.body.data.removed, true);

    const del2 = await request(app)
      .delete(`/api/v1/favorites/${listingId}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(del2.status, HTTP_STATUS.OK);
    assert.equal(del2.body.data.removed, false);
  });

  it('rejects saving sold/inactive listings and hides private details when saved items become unavailable', async () => {
    const soldRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Already Sold',
        description: 'This item is already sold.',
        category: 'Books',
        condition: 'Good',
        listingType: 'FREE',
      });
    const soldId = soldRes.body.data.listing._id;
    await request(app)
      .patch(`/api/v1/listings/${soldId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'SOLD' });

    const saveSold = await request(app)
      .post(`/api/v1/favorites/${soldId}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(saveSold.status, HTTP_STATUS.BAD_REQUEST);

    // Save an available listing, then deactivate it and delete another
    const item1Res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Deactivated Item',
        description: 'Secret description should not leak after deactivation.',
        category: 'Books',
        condition: 'Good',
        listingType: 'SALE',
        price: 15000,
      });
    const item1Id = item1Res.body.data.listing._id;

    const item2Res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Deleted Item',
        description: 'Will be soft deleted by seller.',
        category: 'Other',
        condition: 'Good',
        listingType: 'FREE',
      });
    const item2Id = item2Res.body.data.listing._id;

    await request(app)
      .post(`/api/v1/favorites/${item1Id}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    await request(app)
      .post(`/api/v1/favorites/${item2Id}`)
      .set('Authorization', `Bearer ${buyerAToken}`);

    await request(app)
      .patch(`/api/v1/listings/${item1Id}/visibility`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ isActive: false });
    await request(app)
      .delete(`/api/v1/listings/${item2Id}`)
      .set('Authorization', `Bearer ${sellerToken}`);

    const favsRes = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(favsRes.status, HTTP_STATUS.OK);
    assert.equal(favsRes.body.data.favorites.length, 2);

    const inactiveFav = favsRes.body.data.favorites.find(
      (f) => f.listingId === item1Id
    );
    const deletedFav = favsRes.body.data.favorites.find(
      (f) => f.listingId === item2Id
    );

    assert.equal(inactiveFav.availabilityState, 'INACTIVE');
    assert.equal(inactiveFav.listing, null);
    assert.equal(deletedFav.availabilityState, 'DELETED');
    assert.equal(deletedFav.listing, null);

    // User can still remove unavailable favorites
    const removeInactive = await request(app)
      .delete(`/api/v1/favorites/${item1Id}`)
      .set('Authorization', `Bearer ${buyerAToken}`);
    assert.equal(removeInactive.status, HTTP_STATUS.OK);
    assert.equal(removeInactive.body.data.removed, true);
  });
});
