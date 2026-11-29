const multer = require('multer');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const {
  LISTING_LIMITS,
  ALLOWED_IMAGE_MIME_TYPES,
} = require('../constants/marketplace');

/**
 * Inspect buffer magic bytes to verify actual image content (JPEG, PNG, WebP).
 * Never trust filename extensions or client-supplied MIME headers alone.
 */
function hasValidImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  // JPEG: FF D8 FF
  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (isJpeg) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (isPng) return true;

  // WebP: RIFF....WEBP
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (isWebp) return true;

  return false;
}

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: LISTING_LIMITS.MAX_IMAGE_SIZE_BYTES,
    files: LISTING_LIMITS.MAX_IMAGES,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'Only JPEG, PNG, and WebP images are allowed'
        )
      );
    }
    return cb(null, true);
  },
});

/**
 * Normalize Multer errors into consistent 400 ApiError responses.
 */
function normalizeMulterError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(LISTING_LIMITS.MAX_IMAGE_SIZE_BYTES / (1024 * 1024));
      return new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Each image must be ${maxMb}MB or smaller`
      );
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `You can upload at most ${LISTING_LIMITS.MAX_IMAGES} images per request`
      );
    }
    return new ApiError(HTTP_STATUS.BAD_REQUEST, err.message);
  }

  return err;
}

/**
 * Coerce stringified multipart/form-data fields into types expected by Zod schemas.
 */
function normalizeMultipartListingFields(req) {
  if (!req.body || typeof req.body !== 'object') {
    return;
  }

  if (typeof req.body.price === 'string') {
    const trimmed = req.body.price.trim();
    if (trimmed === '' || trimmed === 'null') {
      req.body.price = trimmed === 'null' ? null : undefined;
    } else {
      const parsed = Number(trimmed);
      req.body.price = Number.isNaN(parsed) ? req.body.price : parsed;
    }
  }

  if (typeof req.body.primaryImageIndex === 'string') {
    const trimmed = req.body.primaryImageIndex.trim();
    if (trimmed === '') {
      delete req.body.primaryImageIndex;
    } else {
      const parsed = Number(trimmed);
      req.body.primaryImageIndex = Number.isNaN(parsed)
        ? req.body.primaryImageIndex
        : parsed;
    }
  }

  if (typeof req.body.removeImagePublicIds === 'string') {
    const trimmed = req.body.removeImagePublicIds.trim();
    if (!trimmed) {
      delete req.body.removeImagePublicIds;
    } else if (trimmed.startsWith('[')) {
      try {
        req.body.removeImagePublicIds = JSON.parse(trimmed);
      } catch {
        // Leave as-is so Zod reports a clean validation error
      }
    } else {
      req.body.removeImagePublicIds = [trimmed];
    }
  }
}

/**
 * Parse multipart/form-data image uploads (field name: "images") and validate magic bytes.
 * Passes through non-multipart JSON requests untouched so JSON-only requests still work.
 */
function uploadListingImagesMiddleware(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  return multerUpload.array('images', LISTING_LIMITS.MAX_IMAGES)(req, res, (err) => {
    if (err) {
      return next(normalizeMulterError(err));
    }

    const files = Array.isArray(req.files) ? req.files : [];
    for (const file of files) {
      if (!hasValidImageMagicBytes(file.buffer)) {
        return next(
          new ApiError(
            HTTP_STATUS.BAD_REQUEST,
            `File "${file.originalname}" is not a valid JPEG, PNG, or WebP image`
          )
        );
      }
    }

    normalizeMultipartListingFields(req);
    return next();
  });
}

/**
 * Parse multipart/form-data single profile picture upload (field name: "profilePicture").
 */
function uploadProfileImageMiddleware(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  return multerUpload.single('profilePicture')(req, res, (err) => {
    if (err) {
      return next(normalizeMulterError(err));
    }

    if (req.file && !hasValidImageMagicBytes(req.file.buffer)) {
      return next(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'Uploaded profile picture is not a valid JPEG, PNG, or WebP image'
        )
      );
    }

    if (req.body && typeof req.body.contactPreferences === 'string') {
      try {
        req.body.contactPreferences = JSON.parse(req.body.contactPreferences);
      } catch {
        // Leave as-is so Zod reports a clean validation error
      }
    }

    return next();
  });
}

module.exports = {
  uploadListingImagesMiddleware,
  uploadProfileImageMiddleware,
  hasValidImageMagicBytes,
};
