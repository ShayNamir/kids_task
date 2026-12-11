import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Gift, Target } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApprovalToast } from '../../../components/kid/ApprovalToast';
import { RewardIcon } from '../../../components/kid/RewardIcon';
import { CoinBadge } from '../../../components/ui';
import { useFeedback } from '../../../hooks/useFeedback';
import { useKidData } from '../../../hooks/useKidData';
import { kidApi } from '../../../lib/kidApi';
import type { KidReward } from '../../../types/kid';
import { kidTheme } from '../../../theme/tokens';

export default function KidShopScreen() {
  const { t, i18n } = useTranslation();
  const { playFeedback } = useFeedback();
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const id = typeof childId === 'string' ? childId : childId?.[0] ?? '';
  const {
    child,
    rewards,
    requestedRewardIds,
    loading,
    toast,
    hideToast,
    setRequestedRewardIds,
  } = useKidData(id);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';
  const coins = child?.coins ?? 0;

  const goal = useMemo(() => {
    const affordable = rewards.filter((reward) => reward.cost <= coins);
    if (affordable.length > 0) {
      return affordable.sort((a, b) => b.cost - a.cost)[0] ?? null;
    }
    return [...rewards].sort((a, b) => a.cost - b.cost)[0] ?? null;
  }, [coins, rewards]);

  async function askReward(reward: KidReward) {
    if (!child || coins < reward.cost || busyId) {
      return;
    }
    try {
      setBusyId(reward.id);
      await kidApi.requestRedemption(reward.id, child.id);
      setRequestedRewardIds((current) => [...current, reward.id]);
      setMessage(t('kid.shop.requested'));
      await playFeedback({ haptic: 'light', sound: 'pop' });
    } catch {
      setMessage(t('kid.shop.requestFailed'));
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !child) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={kidTheme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ApprovalToast
        visible={toast.visible}
        parentName={toast.parentName}
        stars={toast.stars}
        onHide={hideToast}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('kid.shop.title')}</Text>
          <CoinBadge value={coins} />
        </View>

        {goal ? (
          <View style={styles.goal}>
            <Target size={28} color={kidTheme.colors.primary} weight="fill" />
            <View style={styles.goalText}>
              <Text style={styles.goalTitle}>{t('kid.shop.goal')}</Text>
              <Text style={styles.goalBody}>
                {lang === 'he' ? goal.titleHe : goal.titleEn}
                {coins < goal.cost
                  ? ` · ${t('kid.shop.needMore', { count: goal.cost - coins })}`
                  : ` · ${t('kid.shop.ready')}`}
              </Text>
            </View>
          </View>
        ) : null}

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <View style={styles.grid}>
          {rewards.map((reward) => {
            const title = lang === 'he' ? reward.titleHe : reward.titleEn;
            const canAfford = coins >= reward.cost;
            const requested = requestedRewardIds.includes(reward.id);
            return (
              <Pressable
                key={reward.id}
                accessibilityRole="button"
                disabled={!canAfford || requested || busyId === reward.id}
                onPress={() => {
                  void askReward(reward);
                }}
                style={[
                  styles.tile,
                  !canAfford ? styles.tileDisabled : null,
                  requested ? styles.tileRequested : null,
                ]}
              >
                <RewardIcon name={reward.icon} />
                <Text style={styles.tileTitle}>{title}</Text>
                <View style={styles.costRow}>
                  <Gift size={18} color={kidTheme.colors.coinText} weight="fill" />
                  <Text style={styles.cost}>{reward.cost}</Text>
                </View>
                {!canAfford ? (
                  <Text style={styles.more}>
                    {t('kid.shop.needMore', { count: reward.cost - coins })}
                  </Text>
                ) : requested ? (
                  <Text style={styles.more}>{t('kid.shop.waitingParent')}</Text>
                ) : (
                  <Text style={styles.ask}>{t('kid.shop.ask')}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: kidTheme.colors.background },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kidTheme.colors.background,
  },
  content: {
    padding: kidTheme.spacing.xl,
    gap: kidTheme.spacing.lg,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: kidTheme.spacing.md,
  },
  title: {
    flex: 1,
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.title,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  goal: {
    borderRadius: kidTheme.radii.md,
    backgroundColor: kidTheme.colors.successLight,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    padding: kidTheme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.md,
    minHeight: 64,
  },
  goalText: { flex: 1 },
  goalTitle: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  goalBody: {
    marginTop: 4,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  message: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.successDark,
    textAlign: 'start',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: kidTheme.spacing.md,
  },
  tile: {
    width: '47%',
    minHeight: 160,
    borderRadius: kidTheme.radii.md,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    padding: kidTheme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: kidTheme.spacing.sm,
  },
  tileDisabled: {
    opacity: 0.55,
  },
  tileRequested: {
    borderColor: kidTheme.colors.success,
    backgroundColor: kidTheme.colors.successLight,
  },
  tileTitle: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.text,
    textAlign: 'center',
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cost: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.coinText,
  },
  more: {
    fontFamily: kidTheme.fonts.body,
    fontSize: 12,
    color: kidTheme.colors.textMuted,
    textAlign: 'center',
  },
  ask: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.primary,
    textAlign: 'center',
  },
});
