import { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect, Stack, useSegments } from 'expo-router';

import { LocalNotificationBanner } from '../../components/parent';
import { useNotificationsRegistration } from '../../hooks/useNotificationsRegistration';
import { useAuthStore } from '../../stores/authStore';

export default function ParentLayout() {
  const parentUnlocked = useAuthStore((state) => state.parentUnlocked);
  const segments = useSegments();
  const onPinScreen = segments.some((segment) => segment === 'pin');
  useNotificationsRegistration('parent');

  useEffect(() => {
    // Parent layout mount is enough to keep the registration hook alive.
  }, []);

  if (!parentUnlocked && !onPinScreen) {
    return <Redirect href="/(parent)/pin" />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }} />
      {parentUnlocked ? <LocalNotificationBanner /> : null}
    </View>
  );
}
