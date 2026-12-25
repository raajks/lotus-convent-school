import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { MobileNotificationProvider } from '@/context/MobileNotificationContext';
import { SystemControlProvider, useSystemControl } from '@/context/SystemControlContext';
import { MobileNotificationOverlay } from '@/components/MobileNotificationOverlay';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import { SlowNetworkBanner } from '@/components/SlowNetworkBanner';
import { COLORS } from '@/constants/school';

function AppNavigator() {
  const { signOut, user } = useAuth();
  const { getAppGlobalBlock, refreshControl } = useSystemControl();

  const globalBlock = getAppGlobalBlock();
  if (globalBlock) {
    return (
      <>
        <StatusBar style="light" />
        <ServiceLockedScreen
          block={globalBlock}
          onRetry={refreshControl}
          onSignOut={user ? signOut : undefined}
        />
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="school-info" />
        <Stack.Screen name="(admin)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(director)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(teacher)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(student)" options={{ animation: 'fade' }} />
      </Stack>
      <MobileNotificationOverlay />
      <SlowNetworkBanner />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SystemControlProvider>
        <AuthProvider>
          <MobileNotificationProvider>
            <AppNavigator />
          </MobileNotificationProvider>
        </AuthProvider>
      </SystemControlProvider>
    </SafeAreaProvider>
  );
}
