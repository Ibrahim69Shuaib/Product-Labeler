import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { useColorScheme } from '@/hooks/useColorScheme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#E31837',
        tabBarInactiveTintColor: '#666666',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            position: 'absolute',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            borderTopWidth: 0,
            paddingTop: 8,
            paddingBottom: 16,
            height: 80,
          },
          default: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 0,
            paddingTop: 8,
            paddingBottom: 16,
            height: 70,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 4,
          },
        }),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <MaterialCommunityIcons size={28} name="home-variant" color={color} />,
        }}
      />
      <Tabs.Screen
        name="product-scanner"
        options={{
          title: 'Scanner',
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="barcode" size={28} color={color} />,
        }}
      />
    </Tabs>
  );
}