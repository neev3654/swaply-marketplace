import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '@/constants';

/**
 * Secure token persistence wrapper backed by Expo SecureStore on native platforms.
 * Never store plaintext passwords in device storage.
 */
async function getToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
        : null;
    }
    return await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

async function saveToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    }
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, token);
}

async function deleteToken(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      }
      return;
    }
    await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    // Ignore cleanup failures if key is already absent
  }
}

export const tokenStorage = {
  getToken,
  saveToken,
  deleteToken,
};
