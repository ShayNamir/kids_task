import { useState } from 'react';
import {
  DevSettings,
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Updates from 'expo-updates';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FieldLabel, ParentScreenHeader, parentFormStyles } from '../../components/parent';
import { ParentButton, PinPad } from '../../components/ui';
import { useNotificationsRegistration } from '../../hooks/useNotificationsRegistration';
import { changeAppLanguage, type AppLanguage } from '../../i18n';
import { familyApi } from '../../lib/familyApi';
import { parentApi } from '../../lib/parentApi';
import { useAuthStore } from '../../stores/authStore';
import { parentTheme } from '../../theme/tokens';

async function reloadForRtl() {
  if (Platform.OS === 'web' && typeof globalThis.location !== 'undefined') {
    globalThis.location.reload();
    return;
  }
  if (__DEV__ && typeof DevSettings.reload === 'function') {
    DevSettings.reload();
    return;
  }
  try {
    await Updates.reloadAsync();
  } catch {
    // Native reload unavailable in this runtime.
  }
}

type PinStep = 'idle' | 'current' | 'next' | 'confirm';

export default function ParentSettingsScreen() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const lockParent = useAuthStore((state) => state.lockParent);
  const language = (i18n.language.startsWith('he') ? 'he' : 'en') as AppLanguage;

  const [pinStep, setPinStep] = useState<PinStep>('idle');
  const [currentPin, setCurrentPin] = useState<string | null>(null);
  const [pendingPin, setPendingPin] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const notifications = useNotificationsRegistration('parent');

  async function onLanguageChange(next: AppLanguage) {
    if (next === language) {
      return;
    }
    const needsReload = I18nManager.isRTL !== (next === 'he');
    await changeAppLanguage(next);
    if (needsReload) {
      await reloadForRtl();
    }
  }

  function handlePinPad(pin: string) {
    if (!user) {
      return;
    }
    void (async () => {
      setError(null);
      setMessage(null);
      if (pinStep === 'current') {
        const ok = await familyApi.verifyParentPin(user.id, pin);
        if (!ok) {
          setError(t('pin.incorrect'));
          return;
        }
        setCurrentPin(pin);
        setPinStep('next');
        setMessage(t('parent.pinEnterNew'));
        return;
      }
      if (pinStep === 'next') {
        setPendingPin(pin);
        setPinStep('confirm');
        setMessage(t('parent.pinConfirmNew'));
        return;
      }
      if (pinStep === 'confirm') {
        if (!currentPin || pin !== pendingPin) {
          setError(t('onboarding.pinMismatch'));
          setPinStep('next');
          setPendingPin(null);
          setMessage(t('parent.pinEnterNew'));
          return;
        }
        setBusy(true);
        try {
          const ok = await parentApi.changePin(user.id, currentPin, pin);
          if (!ok) {
            setError(t('pin.incorrect'));
            setPinStep('current');
            setCurrentPin(null);
            setPendingPin(null);
            return;
          }
          setMessage(t('parent.pinChanged'));
          setPinStep('idle');
          setCurrentPin(null);
          setPendingPin(null);
        } catch {
          setError(t('parent.saveFailed'));
        } finally {
          setBusy(false);
        }
      }
    })();
  }

  return (
    <SafeAreaView style={parentFormStyles.safe}>
      <ScrollView contentContainerStyle={parentFormStyles.content}>
        <ParentScreenHeader title={t('parent.settingsTitle')} subtitle={t('parent.settingsBody')} />

        <View style={parentFormStyles.section}>
          <FieldLabel label={t('parent.language')} />
          <View style={styles.langRow}>
            <Pressable
              onPress={() => {
                void onLanguageChange('he');
              }}
              style={[styles.langChip, language === 'he' ? styles.langChipActive : null]}
            >
              <Text style={[styles.langLabel, language === 'he' ? styles.langLabelActive : null]}>
                {t('demo.switchToHebrew')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void onLanguageChange('en');
              }}
              style={[styles.langChip, language === 'en' ? styles.langChipActive : null]}
            >
              <Text style={[styles.langLabel, language === 'en' ? styles.langLabelActive : null]}>
                {t('demo.switchToEnglish')}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={parentFormStyles.section}>
          <FieldLabel label={t('parent.notifications')} />
          <Text style={styles.hint}>
            {notifications.permission === 'granted'
              ? t('parent.notificationsEnabled')
              : t('parent.notificationsBody')}
          </Text>
          <ParentButton
            label={
              notifications.busy
                ? t('common.loading')
                : notifications.permission === 'granted'
                  ? t('parent.notificationsEnabled')
                  : t('parent.enableNotifications')
            }
            variant="secondary"
            disabled={notifications.busy || notifications.permission === 'granted'}
            onPress={() => {
              void notifications.enable();
            }}
          />
        </View>

        <View style={parentFormStyles.section}>
          <FieldLabel label={t('parent.changePin')} />
          {pinStep === 'idle' ? (
            <ParentButton
              label={t('parent.changePin')}
              variant="secondary"
              onPress={() => {
                setPinStep('current');
                setMessage(t('parent.pinEnterCurrent'));
                setError(null);
                setCurrentPin(null);
                setPendingPin(null);
              }}
            />
          ) : (
            <View style={styles.pinBox}>
              {message ? <Text style={styles.message}>{message}</Text> : null}
              <PinPad onComplete={handlePinPad} />
              {error ? <Text style={parentFormStyles.error}>{error}</Text> : null}
              <ParentButton
                label={t('parent.cancel')}
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  setPinStep('idle');
                  setMessage(null);
                  setError(null);
                  setCurrentPin(null);
                  setPendingPin(null);
                }}
              />
            </View>
          )}
        </View>

        <ParentButton
          label={t('parent.logout')}
          onPress={() => {
            void (async () => {
              lockParent();
              await signOut();
              router.replace('/login');
            })();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  langRow: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
  },
  langChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  langLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
  },
  langLabelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
  pinBox: {
    gap: parentTheme.spacing.md,
    padding: parentTheme.spacing.md,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
  },
  message: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'center',
  },
  hint: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
    marginBottom: parentTheme.spacing.sm,
  },
});
