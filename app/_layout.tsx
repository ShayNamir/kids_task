import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import i18n, { initI18n } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { useAppFonts } from '../theme/fonts';
import { ThemeProvider } from '../theme/ThemeProvider';
import { kidTheme } from '../theme/tokens';

export default function RootLayout() {
  const fontsLoaded = useAppFonts();
  const [i18nReady, setI18nReady] = useState(false);
  const hydrateAuth = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    let cancelled = false;
    void initI18n().then(() => {
      if (!cancelled) {
        setI18nReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!i18nReady) {
      return;
    }
    void hydrateAuth();
  }, [i18nReady, hydrateAuth]);

  if (!fontsLoaded || !i18nReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={kidTheme.colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kidTheme.colors.background,
  },
});
