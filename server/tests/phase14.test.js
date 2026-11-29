process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_swaply_phase14_suite_12345';
process.env.JWT_EXPIRES_IN = '1h';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const Enquiry = require('../src/models/Enquiry');
const Favorite = require('../src/models/Favorite');
const Notification = require('../src/models/Notification');
const { cloudinary } = require('../src/config/cloudinary');
const { signAccessToken } = require('../src/utils/jwt');
const HTTP_STATUS = require('../src/constants/httpStatus');

const VALID_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

const originalUserFindById = User.findById;
const originalListingCount = Listing.countDocuments;
const originalEnquiryCount = Enquiry.countDocuments;
const originalFavoriteCount = Favorite.countDocuments;
const originalNotificationMethods = {
  find: Notification.find,
  findById: Notification.findById,
  countDocuments: Notification.countDocuments,
  updateMany: Notification.updateMany,
};
const originalCloudinaryUploadStream = cloudinary.uploader.upload_stream;

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    const value = doc[key];
    if (cond === null) {
      if (value !== null && value !== undefined) return false;
      continue;
    }
    if (cond && typeof cond === 'object' && cond.$ne !== undefined) {
      if (String(value) === String(cond.$ne)) return false;
      continue;
    }
    if (String(value) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function createPhase14Store() {
  const users = [];
  const listings = [];
  const enquiries = [];
  const favorites = [];
  const notifications = [];

  function makeUser(name = 'Student') {
    const user = new User({
      _id: new mongoose.Types.ObjectId(),
      name,
      email: `user-${users.length + 1}@campus.edu`,
      password: 'Password123',
      college: 'IIT Roorkee',
      isActive: true,
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    user.save = async () => {
      await user.validate();
      user.updatedAt = new Date();
      return user;
    };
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

  Listing.countDocuments = async (filter) =>
    listings.filter((l) => matchesFilter(l, filter)).length;

  Enquiry.countDocuments = async (filter) =>
    enquiries.filter((e) => matchesFilter(e, filter)).length;

  Favorite.countDocuments = async (filter) =>
    favorites.filter((f) => matchesFilter(f, filter)).length;

  Notification.countDocuments = async (filter) =>
    notifications.filter((n) => matchesFilter(n, filter)).length;

  Notification.findById = async (id) =>
    notifications.find((n) => String(n._id) === String(id)) || null;

  Notification.find = (filter) => {
    let results = notifications.filter((n) => matchesFilter(n, filter));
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
        return Promise.resolve(results);
      },
    };
    return chain;
  };

  Notification.updateMany = async (filter, update) => {
    let modified = 0;
    for (const n of notifications) {
      if (matchesFilter(n, filter)) {
        if (update.$set) {
          for (const [k, v] of Object.entries(update.$set)) {
            n[k] = v;
          }
        }
        modified += 1;
      }
    }
    return { modifiedCount: modified };
  };

  cloudinary.uploader.upload_stream = (_opts, cb) => ({
    end() {
      return cb(null, {
        secure_url: 'https://res.cloudinary.com/demo/image/upload/swaply/avatars/a1.jpg',
        public_id: 'swaply/avatars/a1',
        width: 400,
        height: 400,
      });
    },
  });

  function addNotification(payload) {
    const doc = new Notification(payload);
    doc.createdAt = new Date(Date.now() + notifications.length * 100);
    doc.updatedAt = doc.createdAt;
    doc.save = async () => {
      doc.updatedAt = new Date();
      return doc;
    };
    notifications.push(doc);
    return doc;
  }

  return {
    users,
    listings,
    enquiries,
    favorites,
    notifications,
    makeUser,
    addNotification,
  };
}

afterEach(() => {
  User.findById = originalUserFindById;
  Listing.countDocuments = originalListingCount;
  Enquiry.countDocuments = originalEnquiryCount;
  Favorite.countDocuments = originalFavoriteCount;
  Notification.find = originalNotificationMethods.find;
  Notification.findById = originalNotificationMethods.findById;
  Notification.countDocuments = originalNotificationMethods.countDocuments;
  Notification.updateMany = originalNotificationMethods.updateMany;
  cloudinary.uploader.upload_stream = originalCloudinaryUploadStream;
});

describe('Dashboard Stats, Notifications & Avatar Upload (Phase 14)', () => {
  let store;
  let userA;
  let userB;
  let tokenA;

  beforeEach(() => {
    store = createPhase14Store();
    userA = store.makeUser('User A');
    userB = store.makeUser('User B');
    tokenA = signAccessToken(userA);
  });

  it('returns accurate dashboard statistics excluding deleted listings', async () => {
    store.listings.push(
      { seller: userA._id, status: 'AVAILABLE', isActive: true, deletedAt: null },
      { seller: userA._id, status: 'RESERVED', isActive: true, deletedAt: null },
      { seller: userA._id, status: 'SOLD', isActive: true, deletedAt: null },
      { seller: userA._id, status: 'AVAILABLE', isActive: false, deletedAt: null },
      { seller: userA._id, status: 'AVAILABLE', isActive: false, deletedAt: new Date() }
    );
    store.enquiries.push(
      { seller: userA._id, buyer: userB._id, status: 'PENDING', enquiryType: 'OFFER' },
      { seller: userA._id, buyer: userB._id, status: 'ACCEPTED', enquiryType: 'GENERAL' },
      { seller: userB._id, buyer: userA._id, status: 'PENDING', enquiryType: 'GENERAL' }
    );
    store.favorites.push({ user: userA._id }, { user: userA._id });

    const res = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${tokenA}`);

    assert.equal(res.status, HTTP_STATUS.OK);
    const { stats } = res.body.data;
    assert.equal(stats.totalListings, 4);
    assert.equal(stats.activeAvailableListings, 1);
    assert.equal(stats.reservedListings, 1);
    assert.equal(stats.soldListings, 1);
    assert.equal(stats.inactiveListings, 1);
    assert.equal(stats.totalReceivedEnquiries, 2);
    assert.equal(stats.pendingReceivedEnquiries, 1);
    assert.equal(stats.pendingOffers, 1);
    assert.equal(stats.sentEnquiries, 1);
    assert.equal(stats.savedListingsCount, 2);
  });

  it('lists notifications, enforces ownership on mark-read, and supports mark-all-read', async () => {
    const n1 = store.addNotification({
      recipient: userA._id,
      type: 'ENQUIRY_RECEIVED',
      title: 'New Offer',
      message: 'User B offered ₹300',
    });
    store.addNotification({
      recipient: userA._id,
      type: 'ENQUIRY_ACCEPTED',
      title: 'Offer Accepted',
      message: 'Your offer was accepted',
    });
    const nOther = store.addNotification({
      recipient: userB._id,
      type: 'ENQUIRY_RECEIVED',
      title: 'Other User Alert',
      message: 'Private to User B',
    });

    const unreadBefore = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(unreadBefore.status, HTTP_STATUS.OK);
    assert.equal(unreadBefore.body.data.unreadCount, 2);

    // User A cannot mark User B's notification as read
    const forbidden = await request(app)
      .patch(`/api/v1/notifications/${nOther._id}/read`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(forbidden.status, HTTP_STATUS.FORBIDDEN);

    // Mark single as read
    const markOne = await request(app)
      .patch(`/api/v1/notifications/${n1._id}/read`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(markOne.status, HTTP_STATUS.OK);
    assert.equal(markOne.body.data.notification.isRead, true);

    // Mark all as read
    const markAll = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(markAll.status, HTTP_STATUS.OK);
    assert.equal(markAll.body.data.updatedCount, 1);

    const unreadAfter = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(unreadAfter.body.data.unreadCount, 0);
  });

  it('uploads profile picture via Cloudinary and updates contactPreferences on PATCH /auth/me', async () => {
    const res = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('bio', 'Updated campus bio')
      .field(
        'contactPreferences',
        JSON.stringify({ showEmail: true, showPhone: false, preferredMethod: 'email' })
      )
      .attach('profilePicture', VALID_JPEG_BUFFER, {
        filename: 'avatar.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(res.status, HTTP_STATUS.OK);
    assert.equal(
      res.body.data.user.profilePicture,
      'https://res.cloudinary.com/demo/image/upload/swaply/avatars/a1.jpg'
    );
    assert.equal(res.body.data.user.bio, 'Updated campus bio');
    assert.equal(res.body.data.user.contactPreferences.showEmail, true);
    assert.equal(res.body.data.user.contactPreferences.preferredMethod, 'email');
  });
});
