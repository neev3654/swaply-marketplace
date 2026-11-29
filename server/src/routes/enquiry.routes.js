const express = require('express');
const enquiryController = require('../controllers/enquiry.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate, validateObjectId } = require('../middleware/validate.middleware');
const {
  createEnquirySchema,
  respondEnquirySchema,
  listEnquiriesQuerySchema,
} = require('../validators/enquiry.validator');

const router = express.Router();

// All enquiry endpoints require authentication
router.use(authenticate);

// Static routes before dynamic :id routes
router.get(
  '/sent',
  validate({ query: listEnquiriesQuerySchema }),
  enquiryController.getSentEnquiries
);

router.get(
  '/received',
  validate({ query: listEnquiriesQuerySchema }),
  enquiryController.getReceivedEnquiries
);

router.post(
  '/',
  validate({ body: createEnquirySchema }),
  enquiryController.createEnquiry
);

// Dynamic :id routes
router.get('/:id', validateObjectId('id'), enquiryController.getEnquiryById);

router.patch(
  '/:id/respond',
  validateObjectId('id'),
  validate({ body: respondEnquirySchema }),
  enquiryController.respondToEnquiry
);

router.patch(
  '/:id/cancel',
  validateObjectId('id'),
  enquiryController.cancelEnquiry
);

module.exports = router;
