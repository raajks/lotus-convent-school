import { useCallback } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

export function usePortalBackHandler(options: {
  isHomeTab?: boolean;
  homeRoute?: '/(admin)' | '/(director)' | '/(teacher)' | '/(student)';
  confirmExit?: boolean;
}) {
  const { isHomeTab = false, homeRoute, confirmExit = true } = options;

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;

      const onBackPress = () => {
        if (!isHomeTab && homeRoute) {
          router.navigate(homeRoute);
          return true;
        }
        if (confirmExit) {
          Alert.alert(
            'Exit App',
            'Do you want to exit Lotus Convent School ERP?',
            [
              { text: 'Stay', style: 'cancel' },
              { text: 'Exit', style: 'destructive', onPress: () => BackHandler.exitApp() },
            ],
            { cancelable: true }
          );
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [confirmExit, homeRoute, isHomeTab])
  );
}
