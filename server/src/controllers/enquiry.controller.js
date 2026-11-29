const enquiryService = require('../services/enquiry.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * POST /api/v1/enquiries
 */
const createEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await enquiryService.createEnquiry(
    req.user._id,
    req.validated.body
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Enquiry submitted successfully',
    data: { enquiry },
  });
});

/**
 * GET /api/v1/enquiries/sent
 */
const getSentEnquiries = asyncHandler(async (req, res) => {
  const { enquiries, meta } = await enquiryService.getSentEnquiries(
    req.user._id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Sent enquiries retrieved successfully',
    data: { enquiries },
    meta,
  });
});

/**
 * GET /api/v1/enquiries/received
 */
const getReceivedEnquiries = asyncHandler(async (req, res) => {
  const { enquiries, meta } = await enquiryService.getReceivedEnquiries(
    req.user._id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Received enquiries retrieved successfully',
    data: { enquiries },
    meta,
  });
});

/**
 * GET /api/v1/enquiries/:id
 */
const getEnquiryById = asyncHandler(async (req, res) => {
  const enquiry = await enquiryService.getEnquiryById(
    req.validated.params.id,
    req.user._id
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Enquiry retrieved successfully',
    data: { enquiry },
  });
});

/**
 * PATCH /api/v1/enquiries/:id/respond
 */
const respondToEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await enquiryService.respondToEnquiry(
    req.validated.params.id,
    req.user._id,
    req.validated.body
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message:
      req.validated.body.action === 'ACCEPT'
        ? 'Enquiry accepted successfully'
        : 'Enquiry declined successfully',
    data: { enquiry },
  });
});

/**
 * PATCH /api/v1/enquiries/:id/cancel
 */
const cancelEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await enquiryService.cancelEnquiry(
    req.validated.params.id,
    req.user._id
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Enquiry cancelled successfully',
    data: { enquiry },
  });
});

module.exports = {
  createEnquiry,
  getSentEnquiries,
  getReceivedEnquiries,
  getEnquiryById,
  respondToEnquiry,
  cancelEnquiry,
};
