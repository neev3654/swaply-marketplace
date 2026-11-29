import React, { useContext, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppInput,
  BannerMessage,
  ScreenContainer,
  ScreenHeader,
} from '@/components';
import {
  BorderRadius,
  Colors,
  CONTACT_METHODS,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { AuthContext } from '@/contexts';
import { authService } from '@/services';
import { optimizeListingImage } from '@/utils/imageProcessor';
import { parseApiError } from '@/utils';
import type { ContactMethod } from '@/types';

const METHOD_LABELS: Record<ContactMethod, string> = {
  in_app: 'In-App Enquiries',
  email: 'Email',
  phone: 'Phone',
};

export default function EditProfileScreen() {
  const router = useRouter();
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const [name, setName] = useState(user?.name ?? '');
  const [college, setCollege] = useState(user?.college ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [showEmail, setShowEmail] = useState(
    Boolean(user?.contactPreferences?.showEmail)
  );
  const [showPhone, setShowPhone] = useState(
    Boolean(user?.contactPreferences?.showPhone)
  );
  const [preferredMethod, setPreferredMethod] = useState<ContactMethod>(
    user?.contactPreferences?.preferredMethod ?? 'in_app'
  );
  const [selectedAvatar, setSelectedAvatar] = useState<{
    uri: string;
    fileName: string;
    mimeType: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo Library Permission Needed',
        'Allow photo access to update your profile picture.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) return;

    try {
      const optimized = await optimizeListingImage(result.assets[0], true);
      setSelectedAvatar({
        uri: optimized.uri,
        fileName: optimized.fileName,
        mimeType: optimized.mimeType,
      });
    } catch {
      setErrorMessage('Could not process selected image.');
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setErrorMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }
    if (college.trim().length < 2) {
      setErrorMessage('College or university name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const updatedUser = await authService.updateProfileWithAvatar(
        {
          name: name.trim(),
          college: college.trim(),
          phone: phone.trim(),
          bio: bio.trim(),
          contactPreferences: {
            showEmail,
            showPhone,
            preferredMethod,
          },
        },
        selectedAvatar
      );
      await auth?.updateSession(updatedUser);
      router.back();
    } catch (error) {
      const parsed = parseApiError(error);
      setErrorMessage(parsed.message || 'Could not update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const avatarPreviewUri = selectedAvatar?.uri || user?.profilePicture || '';

  return (
    <ScreenContainer
      scrollable
      keyboardAvoiding
      header={
        <ScreenHeader
          title="Edit Profile"
          subtitle="Account & privacy settings"
          showBack
        />
      }
    >
      <View style={styles.card}>
        {errorMessage ? (
          <BannerMessage variant="error" message={errorMessage} />
        ) : null}

        <View style={styles.avatarSection}>
          <Pressable
            onPress={() => void handlePickAvatar()}
            style={styles.avatarCircle}
            accessibilityRole="button"
            accessibilityLabel="Change profile picture"
          >
            {avatarPreviewUri ? (
              <Image source={{ uri: avatarPreviewUri }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person-outline" size={IconSizes.xl} color={Colors.primary} />
            )}
          </Pressable>
          <AppButton
            title="Change Profile Photo"
            variant="outline"
            size="sm"
            iconName="camera-outline"
            disabled={isSaving}
            onPress={() => void handlePickAvatar()}
          />
        </View>

        <AppInput
          label="Full Name"
          value={name}
          onChangeText={setName}
          editable={!isSaving}
          maxLength={80}
        />

        <AppInput
          label="College / University"
          value={college}
          onChangeText={setCollege}
          editable={!isSaving}
          maxLength={120}
        />

        <AppInput
          label="Phone Number (Optional)"
          value={phone}
          onChangeText={setPhone}
          placeholder="+91 9876543210"
          keyboardType="phone-pad"
          editable={!isSaving}
        />

        <AppInput
          label="Bio (Optional)"
          value={bio}
          onChangeText={setBio}
          placeholder="Tell other students what you usually buy or sell..."
          multiline
          maxLength={300}
          editable={!isSaving}
          style={styles.multiline}
        />

        <View style={styles.privacySection}>
          <Text style={styles.sectionTitle}>Contact Privacy</Text>
          <Text style={styles.privacyNote}>
            Choose whether other students can see your email or phone number on your public seller profile and listings.
          </Text>

          <View style={styles.switchRow}>
            <View style={styles.switchLabelWrap}>
              <Text style={styles.switchTitle}>Share Email Publicly</Text>
              <Text style={styles.switchSub}>
                Allows buyers to email you directly
              </Text>
            </View>
            <Switch
              value={showEmail}
              onValueChange={setShowEmail}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={showEmail ? Colors.primary : Colors.white}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchLabelWrap}>
              <Text style={styles.switchTitle}>Share Phone Publicly</Text>
              <Text style={styles.switchSub}>
                Shows your phone number when provided
              </Text>
            </View>
            <Switch
              value={showPhone}
              onValueChange={setShowPhone}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={showPhone ? Colors.primary : Colors.white}
            />
          </View>

          <Text style={styles.methodLabel}>Preferred Contact Method</Text>
          <View style={styles.methodRow}>
            {CONTACT_METHODS.map((method) => {
              const active = preferredMethod === method;
              return (
                <Pressable
                  key={method}
                  onPress={() => setPreferredMethod(method)}
                  style={[styles.methodChip, active && styles.methodChipActive]}
                >
                  <Text
                    style={[
                      styles.methodText,
                      active && styles.methodTextActive,
                    ]}
                  >
                    {METHOD_LABELS[method]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <AppButton
          title={isSaving ? 'Saving...' : 'Save Profile'}
          loading={isSaving}
          disabled={isSaving}
          onPress={() => void handleSave()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.lg,
    ...Shadows.sm,
  },
  avatarSection: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
    paddingTop: Spacing.sm,
  },
  privacySection: {
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  privacyNote: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  switchLabelWrap: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  switchTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.textPrimary,
  },
  switchSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  methodLabel: {
    fontSize: Typography.sizes.xs + 1,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  methodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  methodChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  methodChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  methodText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  methodTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
});
