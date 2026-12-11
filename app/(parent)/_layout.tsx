import { Redirect, Stack, useSegments } from 'expo-router';

import { useAuthStore } from '../../stores/authStore';

export default function ParentLayout() {
  const parentUnlocked = useAuthStore((state) => state.parentUnlocked);
  const segments = useSegments();
  const onPinScreen = segments.includes('pin');

  if (!parentUnlocked && !onPinScreen) {
    return <Redirect href="/(parent)/pin" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
