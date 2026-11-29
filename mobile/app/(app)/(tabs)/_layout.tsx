import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, IconSizes, Layout, Typography } from '@/constants';

type TabIconName = keyof typeof Ionicons.glyphMap;

function renderTabIcon(activeIcon: TabIconName, inactiveIcon: TabIconName, size = IconSizes.md + 2) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <Ionicons
        name={focused ? activeIcon : inactiveIcon}
        size={size}
        color={focused ? Colors.primary : Colors.textTertiary}
      />
    );
  };
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 6);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: Typography.sizes.xs,
          fontWeight: Typography.weights.semibold,
          marginBottom: 2,
        },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: Layout.tabBarHeight + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: renderTabIcon('home', 'home-outline'),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: renderTabIcon('search', 'search-outline'),
        }}
      />
      <Tabs.Screen
        name="sell"
        options={{
          title: 'Sell',
          tabBarIcon: renderTabIcon('add-circle', 'add-circle-outline', IconSizes.lg + 2),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: 'Saved',
          tabBarIcon: renderTabIcon('heart', 'heart-outline'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: renderTabIcon('person', 'person-outline'),
        }}
      />
    </Tabs>
  );
}
