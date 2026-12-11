import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentButton, ParentCard, PinPad } from '../../components/ui';
import { useAuthStore } from '../../stores/authStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { isValidPin } from '../../utils/pin';
import { parentTheme } from '../../theme/tokens';

export default function OnboardingAccountScreen() {
  const { t } = useTranslation();
  const draft = useOnboardingStore();
  const signUp = useAuthStore((state) => state.signUp);
  const busy = useAuthStore((state) => state.busy);
  const [pinConfirm, setPinConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pinStep, setPinStep] = useState<'create' | 'confirm'>('create');

  const canContinue =
    draft.displayName.trim().length > 1 &&
    draft.email.includes('@') &&
    draft.password.length >= 6 &&
    draft.familyName.trim().length > 1 &&
    isValidPin(draft.pin) &&
    draft.pin === pinConfirm;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <ParentCard title={t('onboarding.accountTitle')} body={t('onboarding.accountBody')}>
          <Text style={styles.label}>{t('auth.displayName')}</Text>
          <TextInput
            style={styles.input}
            value={draft.displayName}
            onChangeText={(displayName) => draft.setAccount({ displayName })}
          />
          <Text style={styles.label}>{t('auth.familyName')}</Text>
          <TextInput
            style={styles.input}
            value={draft.familyName}
            onChangeText={(familyName) => draft.setAccount({ familyName })}
          />
          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
            value={draft.email}
            onChangeText={(email) => draft.setAccount({ email })}
          />
          <Text style={styles.label}>{t('auth.password')}</Text>
          <TextInput
            secureTextEntry
            style={styles.input}
            value={draft.password}
            onChangeText={(password) => draft.setAccount({ password })}
          />

          <Text style={styles.section}>{t('onboarding.pinSetup')}</Text>
          <Text style={styles.hint}>
            {pinStep === 'create' ? t('onboarding.pinCreate') : t('onboarding.pinConfirm')}
          </Text>
          <PinPad
            onComplete={(pin) => {
              if (pinStep === 'create') {
                draft.setAccount({ pin });
                setPinStep('confirm');
                setError(null);
                return;
              }
              setPinConfirm(pin);
              if (pin !== draft.pin) {
                setError(t('onboarding.pinMismatch'));
                setPinStep('create');
                draft.setAccount({ pin: '' });
                setPinConfirm('');
              }
            }}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <ParentButton
              label={busy ? t('common.loading') : t('onboarding.next')}
              disabled={!canContinue || busy}
              onPress={() => {
                void (async () => {
                  try {
                    setError(null);
                    const existingUser = useAuthStore.getState().user;
                    if (!existingUser) {
                      await signUp(draft.email, draft.password, draft.displayName);
                    }
                    router.push('/onboarding/child');
                  } catch {
                    setError(t('auth.signUpFailed'));
                  }
                })();
              }}
            />
          </View>
        </ParentCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: parentTheme.colors.background },
  content: { padding: parentTheme.spacing.xl, gap: parentTheme.spacing.lg },
  label: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    marginBottom: parentTheme.spacing.xs,
    textAlign: 'start',
  },
  input: {
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    borderRadius: parentTheme.radii.md,
    paddingHorizontal: parentTheme.spacing.md,
    paddingVertical: parentTheme.spacing.md,
    marginBottom: parentTheme.spacing.md,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
    minHeight: 48,
  },
  section: {
    marginTop: parentTheme.spacing.sm,
    marginBottom: parentTheme.spacing.sm,
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  hint: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    marginBottom: parentTheme.spacing.md,
    textAlign: 'start',
  },
  error: {
    marginTop: parentTheme.spacing.sm,
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
  },
  actions: { marginTop: parentTheme.spacing.lg },
});
