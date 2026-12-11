import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentCard, PinPad } from '../../components/ui';
import { familyApi } from '../../lib/familyApi';
import { useAuthStore } from '../../stores/authStore';
import { parentTheme } from '../../theme/tokens';

export default function ParentPinScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const parentUnlocked = useAuthStore((state) => state.parentUnlocked);
  const unlockParent = useAuthStore((state) => state.unlockParent);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (parentUnlocked) {
    return <Redirect href="/(parent)/dashboard" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <ParentCard title={t('pin.gateTitle')} body={t('pin.gateBody')}>
          <PinPad
            onComplete={(pin) => {
              void (async () => {
                const ok = await familyApi.verifyParentPin(user.id, pin);
                if (!ok) {
                  setError(t('pin.incorrect'));
                  return;
                }
                setError(null);
                unlockParent();
                router.replace('/(parent)/dashboard');
              })();
            }}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ParentCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: parentTheme.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: parentTheme.spacing.xl,
  },
  error: {
    marginTop: parentTheme.spacing.md,
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    textAlign: 'center',
  },
});
