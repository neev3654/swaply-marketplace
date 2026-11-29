const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

const LISTINGS_FOLDER = 'swaply/listings';

/**
 * Upload a single in-memory image buffer to Cloudinary using upload_stream.
 */
function uploadBufferToCloudinary(buffer, options = {}) {
  if (!isCloudinaryConfigured() && process.env.NODE_ENV !== 'test') {
    return Promise.reject(
      new ApiError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        'Image upload service is not configured'
      )
    );
  }

  const folder = options.folder || LISTINGS_FOLDER;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(
            new ApiError(
              HTTP_STATUS.BAD_GATEWAY,
              'Failed to upload image to media storage'
            )
          );
        }

        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width || null,
          height: result.height || null,
          isPrimary: false,
        });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Destroy multiple Cloudinary image assets safely (best-effort, never throws).
 */
async function destroyCloudinaryAssets(publicIds = []) {
  const ids = (Array.isArray(publicIds) ? publicIds : []).filter(
    (id) => typeof id === 'string' && id.trim().length > 0
  );

  if (ids.length === 0) {
    return;
  }

  await Promise.allSettled(
    ids.map((publicId) =>
      cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    )
  );
}

/**
 * Upload a batch of validated image files to Cloudinary.
 * Rolls back all already-uploaded assets in the batch if any single upload fails.
 */
async function uploadListingImages(files = [], options = {}) {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const results = await Promise.allSettled(
    files.map((file) => uploadBufferToCloudinary(file.buffer, options))
  );

  const succeeded = [];
  let firstError = null;

  for (const outcome of results) {
    if (outcome.status === 'fulfilled') {
      succeeded.push(outcome.value);
    } else if (!firstError) {
      firstError = outcome.reason;
    }
  }

  if (firstError) {
    // Clean up any partial uploads from this batch to prevent orphaned assets
    await destroyCloudinaryAssets(succeeded.map((img) => img.publicId));
    throw firstError;
  }

  return succeeded;
}

module.exports = {
  uploadBufferToCloudinary,
  uploadListingImages,
  destroyCloudinaryAssets,
};
