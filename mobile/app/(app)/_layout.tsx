import { Stack } from 'expo-router';
import { Colors } from '@/constants';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="listings/[id]" />
      <Stack.Screen name="listings/edit/[id]" />
      <Stack.Screen name="sellers/[id]" />
      <Stack.Screen name="dashboard/index" />
      <Stack.Screen name="enquiries/index" />
      <Stack.Screen name="notifications/index" />
    </Stack>
  );
}
