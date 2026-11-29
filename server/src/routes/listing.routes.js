const express = require('express');
const listingController = require('../controllers/listing.controller');
const { authenticate, optionalAuthenticate } = require('../middleware/auth.middleware');
const { validate, validateObjectId } = require('../middleware/validate.middleware');
const { uploadListingImagesMiddleware } = require('../middleware/upload.middleware');
const {
  createListingSchema,
  updateListingSchema,
  updateListingStatusSchema,
  updateListingVisibilitySchema,
  discoverListingsQuerySchema,
  myListingsQuerySchema,
} = require('../validators/listing.validator');

const router = express.Router();

// Static routes MUST be registered before dynamic :id routes
router.get(
  '/mine',
  authenticate,
  validate({ query: myListingsQuerySchema }),
  listingController.getMyListings
);

router.get(
  '/',
  validate({ query: discoverListingsQuerySchema }),
  listingController.getListings
);

router.post(
  '/',
  authenticate,
  uploadListingImagesMiddleware,
  validate({ body: createListingSchema }),
  listingController.createListing
);

// Dynamic :id routes
router.get(
  '/:id/similar',
  validateObjectId('id'),
  listingController.getSimilarListings
);

router.get(
  '/:id',
  validateObjectId('id'),
  optionalAuthenticate,
  listingController.getListingById
);

router.patch(
  '/:id',
  authenticate,
  validateObjectId('id'),
  uploadListingImagesMiddleware,
  validate({ body: updateListingSchema }),
  listingController.updateListing
);

router.delete(
  '/:id',
  authenticate,
  validateObjectId('id'),
  listingController.deleteListing
);

router.patch(
  '/:id/status',
  authenticate,
  validateObjectId('id'),
  validate({ body: updateListingStatusSchema }),
  listingController.updateListingStatus
);

router.patch(
  '/:id/visibility',
  authenticate,
  validateObjectId('id'),
  validate({ body: updateListingVisibilitySchema }),
  listingController.updateListingVisibility
);

module.exports = router;
