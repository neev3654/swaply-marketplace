const express = require('express');
const favoriteController = require('../controllers/favorite.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate, validateObjectId } = require('../middleware/validate.middleware');
const { paginationQuerySchema } = require('../validators/common.validator');

const router = express.Router();

// All favorites endpoints require authentication
router.use(authenticate);

router.get(
  '/',
  validate({ query: paginationQuerySchema }),
  favoriteController.getFavorites
);

router.post(
  '/:listingId',
  validateObjectId('listingId'),
  favoriteController.saveFavorite
);

router.delete(
  '/:listingId',
  validateObjectId('listingId'),
  favoriteController.removeFavorite
);

module.exports = router;
