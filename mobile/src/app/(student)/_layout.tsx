import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, CalendarDays, Home, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/school';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';
import { useSystemControl } from '@/context/SystemControlContext';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';

export default function StudentTabLayout() {
  const { user, isLoading, signOut } = useAuth();
  const { getPortalBlock, refreshControl } = useSystemControl();
  const insets = useSafeAreaInsets();

  const portalBlock = getPortalBlock('student');

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
    } else if (user.role !== 'student') {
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
    <>
      <StatusBar style="dark" />
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.royalBlue,
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: '#E8EFFD',
          height: 64 + insets.bottom,
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 8,
          shadowColor: COLORS.navyDark,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused}>
              <Home size={22} color={color} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused}>
              <CalendarDays size={22} color={color} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Notifications',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused}>
              <Bell size={22} color={color} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused}>
              <User size={22} color={color} />
            </TabIconWrapper>
          ),
        }}
      />

      {/* Hidden sub-pages accessible from the 3x3 Home Grid */}
      <Tabs.Screen name="attendance" options={{ href: null }} />
      <Tabs.Screen name="academics" options={{ href: null }} />
      <Tabs.Screen name="fees" options={{ href: null }} />
      <Tabs.Screen name="gallery" options={{ href: null }} />
    </Tabs>
    </>
  );
}

function TabIconWrapper({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.iconBox}>
      {children}
      {focused ? <View style={styles.activeBar} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBar: {
    marginTop: 3,
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.royalBlue,
  },
});
