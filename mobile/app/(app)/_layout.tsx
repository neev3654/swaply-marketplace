import { Stack } from 'expo-router';
import { Colors } from '@/constants';
import { FavoritesProvider } from '@/contexts';

export default function AppLayout() {
  return (
    <FavoritesProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        <Stack.Screen name="listings/[id]" />
        <Stack.Screen name="listings/mine" />
        <Stack.Screen name="listings/edit/[id]" />
        <Stack.Screen name="sellers/[id]" />
        <Stack.Screen name="dashboard/index" />
        <Stack.Screen name="enquiries/index" />
        <Stack.Screen name="enquiries/[id]" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/password" />
      </Stack>
    </FavoritesProvider>
  );
}
