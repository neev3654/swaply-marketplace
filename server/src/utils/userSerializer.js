/**
 * Serialize a User document for the authenticated owner's private profile endpoints.
 * Excludes password hashes and internal session/security metadata.
 */
function serializePrivateUser(user) {
  if (!user) return null;

  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    college: user.college,
    phone: user.phone || '',
    profilePicture: user.profilePicture || '',
    bio: user.bio || '',
    contactPreferences: {
      showEmail: Boolean(user.contactPreferences?.showEmail),
      showPhone: Boolean(user.contactPreferences?.showPhone),
      preferredMethod: user.contactPreferences?.preferredMethod || 'in_app',
    },
    isEmailVerified: Boolean(user.isEmailVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Serialize a User document for public seller profiles and listing cards.
 * Shares email/phone only when explicitly allowed via contactPreferences.
 */
function serializePublicUser(user) {
  if (!user) return null;

  const showEmail = Boolean(user.contactPreferences?.showEmail);
  const showPhone = Boolean(user.contactPreferences?.showPhone) && Boolean(user.phone);

  const profile = {
    _id: String(user._id),
    name: user.name,
    college: user.college,
    profilePicture: user.profilePicture || '',
    bio: user.bio || '',
    contactPreferences: {
      showEmail,
      showPhone: Boolean(user.contactPreferences?.showPhone),
      preferredMethod: user.contactPreferences?.preferredMethod || 'in_app',
    },
    createdAt: user.createdAt,
  };

  if (showEmail) {
    profile.email = user.email;
  }

  if (showPhone) {
    profile.phone = user.phone;
  }

  return profile;
}

module.exports = {
  serializePrivateUser,
  serializePublicUser,
};
