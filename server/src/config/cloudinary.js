const { v2: cloudinary } = require('cloudinary');
const { env } = require('./env');

/**
 * Configure Cloudinary SDK exclusively from validated backend environment variables.
 */
function configureCloudinary() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  return cloudinary;
}

function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

configureCloudinary();

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
};
