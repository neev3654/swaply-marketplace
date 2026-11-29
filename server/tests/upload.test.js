process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_upload_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const { cloudinary } = require('../src/config/cloudinary');
const { hasValidImageMagicBytes } = require('../src/middleware/upload.middleware');
const { signAccessToken } = require('../src/utils/jwt');
const HTTP_STATUS = require('../src/constants/httpStatus');

const VALID_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const FAKE_TEXT_BUFFER = Buffer.from('console.log("not an image at all");');

const originalUserFindById = User.findById;
const originalListingMethods = {
  create: Listing.create,
  findOne: Listing.findOne,
};
const originalCloudinary = {
  upload_stream: cloudinary.uploader.upload_stream,
  destroy: cloudinary.uploader.destroy,
};

function createTestEnvironment() {
  const users = [];
  const listings = [];
  const uploadedPublicIds = [];
  const destroyedPublicIds = [];

  function makeUser(name = 'Seller One') {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name,
      email: `user-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: 'IIT Delhi',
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

  let uploadCount = 0;
  let failOnUploadIndex = -1;

  cloudinary.uploader.upload_stream = (_opts, cb) => {
    const idx = uploadCount++;
    return {
      end() {
        if (failOnUploadIndex === idx) {
          return cb(new Error('Simulated Cloudinary outage'));
        }
        const publicId = `swaply/listings/mock_${idx + 1}`;
        uploadedPublicIds.push(publicId);
        return cb(null, {
          secure_url: `https://res.cloudinary.com/demo/image/upload/${publicId}.jpg`,
          public_id: publicId,
          width: 1200,
          height: 900,
        });
      },
    };
  };

  cloudinary.uploader.destroy = async (publicId) => {
    destroyedPublicIds.push(publicId);
    return { result: 'ok' };
  };

  return {
    users,
    listings,
    uploadedPublicIds,
    destroyedPublicIds,
    makeUser,
    setFailOnUploadIndex(i) {
      failOnUploadIndex = i;
    },
  };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.create = originalListingMethods.create;
  Listing.findOne = originalListingMethods.findOne;
  cloudinary.uploader.upload_stream = originalCloudinary.upload_stream;
  cloudinary.uploader.destroy = originalCloudinary.destroy;
});

describe('Product Image Upload System (Phase 07)', () => {
  let env;
  let seller;
  let otherUser;
  let sellerToken;
  let otherToken;

  beforeEach(() => {
    env = createTestEnvironment();
    seller = env.makeUser('Aarav Seller');
    otherUser = env.makeUser('Riya Other');
    sellerToken = signAccessToken(seller);
    otherToken = signAccessToken(otherUser);
  });

  it('validates JPEG/PNG/WebP magic bytes and rejects disguised non-image files', () => {
    assert.equal(hasValidImageMagicBytes(VALID_JPEG_BUFFER), true);
    assert.equal(hasValidImageMagicBytes(VALID_PNG_BUFFER), true);
    assert.equal(hasValidImageMagicBytes(FAKE_TEXT_BUFFER), false);
  });

  it('uploads multiple valid images during listing creation and sets primary image', async () => {
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'Graphing Calculator')
      .field('description', 'TI-84 Plus CE in great working condition.')
      .field('category', 'Electronics')
      .field('condition', 'Like New')
      .field('listingType', 'SALE')
      .field('price', '350000')
      .field('primaryImageIndex', '1')
      .attach('images', VALID_JPEG_BUFFER, { filename: 'front.jpg', contentType: 'image/jpeg' })
      .attach('images', VALID_PNG_BUFFER, { filename: 'back.png', contentType: 'image/png' });

    assert.equal(res.status, HTTP_STATUS.CREATED);
    assert.equal(res.body.data.listing.images.length, 2);
    assert.equal(res.body.data.listing.images[0].isPrimary, false);
    assert.equal(res.body.data.listing.images[1].isPrimary, true);
    assert.match(res.body.data.listing.images[0].url, /^https:\/\/res\.cloudinary\.com/);
    assert.equal(env.uploadedPublicIds.length, 2);
  });

  it('rejects disguised non-image uploads with .jpg extension and >5 images', async () => {
    const fakeRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'Disguised File Test')
      .field('description', 'Testing magic byte verification on uploaded files.')
      .field('category', 'Other')
      .field('condition', 'Good')
      .field('listingType', 'FREE')
      .attach('images', FAKE_TEXT_BUFFER, { filename: 'malware.jpg', contentType: 'image/jpeg' });

    assert.equal(fakeRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(env.uploadedPublicIds.length, 0);

    const tooManyReq = request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'Too Many Images')
      .field('description', 'Uploading 6 images should be rejected by limit 5.')
      .field('category', 'Other')
      .field('condition', 'Good')
      .field('listingType', 'FREE');

    for (let i = 0; i < 6; i += 1) {
      tooManyReq.attach('images', VALID_JPEG_BUFFER, {
        filename: `img-${i}.jpg`,
        contentType: 'image/jpeg',
      });
    }

    const tooManyRes = await tooManyReq;
    assert.equal(tooManyRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(env.uploadedPublicIds.length, 0);
  });

  it('rolls back partial Cloudinary uploads if one image fails mid-batch', async () => {
    env.setFailOnUploadIndex(1);

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'Partial Failure Test')
      .field('description', 'Second upload fails and first upload must be cleaned up.')
      .field('category', 'Books')
      .field('condition', 'Good')
      .field('listingType', 'FREE')
      .attach('images', VALID_JPEG_BUFFER, { filename: 'img1.jpg', contentType: 'image/jpeg' })
      .attach('images', VALID_PNG_BUFFER, { filename: 'img2.png', contentType: 'image/png' });

    assert.equal(res.status, HTTP_STATUS.BAD_GATEWAY);
    assert.deepEqual(env.destroyedPublicIds, ['swaply/listings/mock_1']);
    assert.equal(env.listings.length, 0);
  });

  it('rolls back uploaded Cloudinary images if DB listing creation fails', async () => {
    Listing.create = async () => {
      throw new Error('Simulated MongoDB write failure');
    };

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'DB Failure Rollback')
      .field('description', 'Uploaded image should be destroyed if DB create throws.')
      .field('category', 'Books')
      .field('condition', 'Good')
      .field('listingType', 'FREE')
      .attach('images', VALID_JPEG_BUFFER, { filename: 'img1.jpg', contentType: 'image/jpeg' });

    assert.equal(res.status, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    assert.deepEqual(env.destroyedPublicIds, ['swaply/listings/mock_1']);
  });

  it('preserves, removes, and replaces images on edit and enforces ownership', async () => {
    const createRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('title', 'Desk Chair')
      .field('description', 'Ergonomic mesh study chair in great condition.')
      .field('category', 'Furniture')
      .field('condition', 'Excellent')
      .field('listingType', 'SALE')
      .field('price', '150000')
      .attach('images', VALID_JPEG_BUFFER, { filename: 'img1.jpg', contentType: 'image/jpeg' })
      .attach('images', VALID_PNG_BUFFER, { filename: 'img2.png', contentType: 'image/png' });

    const listingId = createRes.body.data.listing._id;
    const firstPublicId = createRes.body.data.listing.images[0].publicId;
    const secondPublicId = createRes.body.data.listing.images[1].publicId;

    // Non-owner cannot replace or remove images
    const forbiddenRes = await request(app)
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .field('removeImagePublicIds', JSON.stringify([firstPublicId]));
    assert.equal(forbiddenRes.status, HTTP_STATUS.FORBIDDEN);
    assert.equal(env.destroyedPublicIds.length, 0);

    // Owner removes first image and adds a new third image
    const editRes = await request(app)
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .field('removeImagePublicIds', JSON.stringify([firstPublicId]))
      .field('primaryImagePublicId', secondPublicId)
      .attach('images', VALID_JPEG_BUFFER, { filename: 'img3.jpg', contentType: 'image/jpeg' });

    assert.equal(editRes.status, HTTP_STATUS.OK);
    assert.equal(editRes.body.data.listing.images.length, 2);
    assert.equal(editRes.body.data.listing.images[0].publicId, secondPublicId);
    assert.equal(editRes.body.data.listing.images[0].isPrimary, true);
    assert.deepEqual(env.destroyedPublicIds, [firstPublicId]);
  });
});
