const express = require('express');
const userController = require('../controllers/user.controller');
const { validate, validateObjectId } = require('../middleware/validate.middleware');
const { paginationQuerySchema } = require('../validators/common.validator');

const router = express.Router();

router.get('/:id', validateObjectId('id'), userController.getSellerProfile);

router.get(
  '/:id/listings',
  validateObjectId('id'),
  validate({ query: paginationQuerySchema }),
  userController.getSellerListings
);

module.exports = router;
