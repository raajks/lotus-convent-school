import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { LayoutDashboard, Megaphone, UserCircle, Users, Clock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/school';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';
import { useSystemControl } from '@/context/SystemControlContext';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';

export default function AdminTabLayout() {
  const { user, isLoading, signOut } = useAuth();
  const { getPortalBlock, refreshControl } = useSystemControl();
  const insets = useSafeAreaInsets();

  const portalBlock = getPortalBlock('admin');

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
    } else if (user.role !== 'admin') {
      router.replace(getHomeRouteForRole(user.role));
    }
  }, [isLoading, user]);

  if (portalBlock) {
    return (
      <ServiceLockedScreen
        block={portalBlock}
        onRetry={refreshControl}
        onSignOut={signOut}
      />
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          height: 60 + insets.bottom,
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: 'Students',
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="schedules"
        options={{
          title: 'Schedules',
          tabBarIcon: ({ color, size }) => <Clock size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notices"
        options={{
          title: 'Notices',
          tabBarIcon: ({ color, size }) => <Megaphone size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <UserCircle size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
