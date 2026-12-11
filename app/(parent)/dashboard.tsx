import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { GearSix } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  PendingRequestsCard,
  QuickAccessGrid,
  TodayProgressSection,
} from '../../components/parent';
import { usePendingRequests } from '../../hooks/usePendingRequests';
import { useTodayProgress } from '../../hooks/useTodayProgress';
import { useChildrenStore } from '../../stores/childrenStore';
import { useFamilyStore } from '../../stores/familyStore';
import { parentTheme } from '../../theme/tokens';

export default function ParentDashboardScreen() {
  const { t } = useTranslation();
  const parent = useFamilyStore((state) => state.parent);
  const refreshFamily = useFamilyStore((state) => state.refresh);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const pending = usePendingRequests();
  const today = useTodayProgress();

  useEffect(() => {
    void Promise.all([refreshFamily(), refreshChildren()]);
  }, [refreshFamily, refreshChildren]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.greetingWrap}>
            <Text style={styles.greeting}>
              {t('parent.greeting', { name: parent?.displayName ?? '' })}
            </Text>
            <Text style={styles.greetingSub}>{t('parent.greetingSub')}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('parent.navSettings')}
            onPress={() => router.push('/(parent)/settings')}
            style={styles.settingsBtn}
          >
            <GearSix size={24} color={parentTheme.colors.primary} weight="bold" />
          </Pressable>
        </View>

        <PendingRequestsCard
          items={pending.items}
          loading={pending.loading}
          busyId={pending.busyId}
          onApproveCompletion={(id) => {
            void pending.approveCompletion(id);
          }}
          onReturnCompletion={(id) => {
            void pending.returnCompletion(id);
          }}
          onResolveRedemption={(id, fulfil) => {
            void pending.resolveRedemption(id, fulfil);
          }}
        />

        <TodayProgressSection items={today.items} />
        <QuickAccessGrid />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: parentTheme.colors.background,
  },
  content: {
    padding: parentTheme.spacing.xl,
    gap: parentTheme.spacing.xl,
    paddingBottom: 48,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: parentTheme.spacing.md,
  },
  greetingWrap: {
    flex: 1,
    gap: 4,
  },
  greeting: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  greetingSub: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
