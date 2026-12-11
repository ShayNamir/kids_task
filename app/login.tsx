import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentButton, ParentCard } from '../components/ui';
import { useAuthStore } from '../stores/authStore';
import { useChildrenStore } from '../stores/childrenStore';
import { useFamilyStore } from '../stores/familyStore';
import { parentTheme } from '../theme/tokens';

export default function LoginScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const busy = useAuthStore((state) => state.busy);
  const signIn = useAuthStore((state) => state.signIn);
  const refreshFamily = useFamilyStore((state) => state.refresh);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const [email, setEmail] = useState('parent@demo.local');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Redirect href="/" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <ParentCard title={t('auth.loginTitle')} body={t('auth.loginBody')}>
          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
          />
          <Text style={styles.label}>{t('auth.password')}</Text>
          <TextInput
            secureTextEntry
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <ParentButton
            label={busy ? t('common.loading') : t('auth.loginAction')}
            disabled={busy}
            onPress={() => {
              void (async () => {
                try {
                  setError(null);
                  await signIn(email, password);
                  await Promise.all([refreshFamily(), refreshChildren()]);
                  router.replace('/');
                } catch {
                  setError(t('auth.loginFailed'));
                }
              })();
            }}
          />
          <Pressable
            accessibilityRole="button"
            disabled
            style={styles.stub}
            onPress={() => undefined}
          >
            <Text style={styles.stubLabel}>{t('auth.googleStub')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled
            style={styles.stub}
            onPress={() => undefined}
          >
            <Text style={styles.stubLabel}>{t('auth.appleStub')}</Text>
          </Pressable>
          <Link href="/onboarding/account" style={styles.link}>
            {t('auth.goToSignup')}
          </Link>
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
  error: {
    color: parentTheme.colors.primary,
    marginBottom: parentTheme.spacing.sm,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
  },
  stub: {
    marginTop: parentTheme.spacing.sm,
    minHeight: 44,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  stubLabel: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
  },
  link: {
    marginTop: parentTheme.spacing.lg,
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    textAlign: 'center',
  },
});
