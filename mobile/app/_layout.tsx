import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ScreenLoading, SessionRecoveryView } from '@/components';
import { Colors } from '@/constants';
import { AuthProvider } from '@/contexts';
import { useAuth } from '@/hooks';

// Keep native splash screen visible until initial session check finishes
SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigation() {
  const {
    isAuthenticated,
    isLoading,
    restoreError,
    restoreSession,
    logout,
  } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  useEffect(() => {
    if (!navigationState?.key || isLoading || restoreError) {
      return;
    }

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && !inAppGroup) {
      router.replace('/(app)/(tabs)');
    }
  }, [navigationState?.key, isLoading, restoreError, isAuthenticated, segments, router]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>

      {isLoading ? (
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          <ScreenLoading />
        </View>
      ) : restoreError ? (
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          <SessionRecoveryView
            message={restoreError}
            onRetry={() => {
              void restoreSession();
            }}
            onLogout={() => {
              void logout();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigation />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  overlay: {
    zIndex: 10,
  },
});
