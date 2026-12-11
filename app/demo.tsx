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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Confetti as ConfettiIcon, House } from 'phosphor-react-native';
import * as Updates from 'expo-updates';

import {
  CoinBadge,
  Confetti,
  KidButton,
  KidCard,
  ParentButton,
  ParentCard,
  PinPad,
  ProgressBar,
} from '../components/ui';
import { changeAppLanguage, type AppLanguage } from '../i18n';
import { useTheme, type ThemeMode } from '../theme/ThemeProvider';
import { kidTheme, parentTheme } from '../theme/tokens';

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

export default function DemoScreen() {
  const { t, i18n } = useTranslation();
  const { mode, setMode } = useTheme();
  const [confettiActive, setConfettiActive] = useState(false);
  const [pinMessage, setPinMessage] = useState('');
  const language = (i18n.language.startsWith('he') ? 'he' : 'en') as AppLanguage;
  const isKid = mode === 'kid';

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

  function onModeChange(next: ThemeMode) {
    setMode(next);
    setPinMessage('');
  }

  function triggerConfetti() {
    setConfettiActive(false);
    requestAnimationFrame(() => setConfettiActive(true));
    setTimeout(() => setConfettiActive(false), 1600);
  }

  return (
    <SafeAreaView
      style={[
        styles.safe,
        {
          backgroundColor: isKid
            ? kidTheme.colors.background
            : parentTheme.colors.background,
        },
      ]}
    >
      <Confetti active={confettiActive} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          style={[
            styles.title,
            {
              color: isKid ? kidTheme.colors.text : parentTheme.colors.text,
              fontFamily: isKid ? kidTheme.fonts.title : parentTheme.fonts.title,
              fontSize: isKid ? kidTheme.fontSizes.title : parentTheme.fontSizes.title,
            },
          ]}
        >
          {t('demo.title')}
        </Text>
        <Text
          style={[
            styles.subtitle,
            {
              color: isKid ? kidTheme.colors.textMuted : parentTheme.colors.textMuted,
              fontFamily: isKid ? kidTheme.fonts.body : parentTheme.fonts.body,
            },
          ]}
        >
          {t('demo.subtitle')}
        </Text>

        <View style={styles.row}>
          <ModeChip
            label={t('demo.kidMode')}
            active={isKid}
            onPress={() => onModeChange('kid')}
            activeColor={kidTheme.colors.primary}
          />
          <ModeChip
            label={t('demo.parentMode')}
            active={!isKid}
            onPress={() => onModeChange('parent')}
            activeColor={parentTheme.colors.primary}
          />
        </View>

        <Text
          style={[
            styles.sectionLabel,
            {
              color: isKid ? kidTheme.colors.textMuted : parentTheme.colors.textMuted,
              fontFamily: isKid ? kidTheme.fonts.body : parentTheme.fonts.body,
            },
          ]}
        >
          {t('demo.language')}
        </Text>
        <View style={styles.row}>
          <ModeChip
            label={t('demo.switchToHebrew')}
            active={language === 'he'}
            onPress={() => {
              void onLanguageChange('he');
            }}
            activeColor={kidTheme.colors.success}
          />
          <ModeChip
            label={t('demo.switchToEnglish')}
            active={language === 'en'}
            onPress={() => {
              void onLanguageChange('en');
            }}
            activeColor={parentTheme.colors.primary}
          />
        </View>

        {isKid ? (
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.kidLabel}>{t('demo.coinsLabel')}</Text>
              <CoinBadge value={12} />
            </View>

            <Text style={styles.kidLabel}>{t('demo.progressLabel')}</Text>
            <ProgressBar progress={0.65} />

            <KidCard
              title={t('demo.sampleTask')}
              subtitle={t('demo.sampleTaskHint')}
              icon={House}
              trailing={<CoinBadge value={3} />}
            />

            <KidButton
              label={t('demo.doneButton')}
              icon={CheckCircle}
              variant="success"
              onPress={triggerConfetti}
            />

            <KidButton
              label={t('demo.triggerConfetti')}
              icon={ConfettiIcon}
              onPress={triggerConfetti}
            />
          </View>
        ) : (
          <View style={styles.section}>
            <ParentCard
              title={t('demo.parentSectionTitle')}
              body={t('demo.parentCardBody')}
            >
              <View style={styles.parentActions}>
                <ParentButton label={t('demo.parentPrimary')} onPress={() => undefined} />
                <ParentButton
                  label={t('demo.parentSecondary')}
                  variant="secondary"
                  onPress={() => undefined}
                />
              </View>
            </ParentCard>

            <Text style={styles.parentLabel}>{t('demo.pinTitle')}</Text>
            <PinPad
              onComplete={(pin) => {
                setPinMessage(`${t('demo.pinComplete')}: ${pin}`);
              }}
            />
            {pinMessage ? <Text style={styles.parentLabel}>{pinMessage}</Text> : null}

            <ParentButton
              label={t('demo.triggerConfetti')}
              onPress={triggerConfetti}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type ModeChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  activeColor: string;
};

function ModeChip({ label, active, onPress, activeColor }: ModeChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? activeColor : '#FFFFFF',
          borderColor: active ? activeColor : '#D3D1C7',
        },
      ]}
    >
      <Text style={[styles.chipLabel, { color: active ? '#FFFFFF' : '#2C2C2A' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 16,
    paddingBottom: 48,
  },
  title: {
    textAlign: 'start',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'start',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  section: {
    gap: 16,
    marginTop: 8,
  },
  sectionLabel: {
    fontSize: 14,
    textAlign: 'start',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 15,
    fontFamily: parentTheme.fonts.body,
  },
  kidLabel: {
    color: kidTheme.colors.text,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    textAlign: 'start',
  },
  parentLabel: {
    color: parentTheme.colors.text,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    textAlign: 'start',
  },
  parentActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
});
