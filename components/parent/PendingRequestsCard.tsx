import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CheckCircle, ArrowUUpLeft, ListChecks } from 'phosphor-react-native';

import { ParentButton } from '../ui';
import { resolveIcon } from '../../lib/icons';
import type { PendingRequest } from '../../types/parent';
import { parentTheme } from '../../theme/tokens';

type PendingRequestsCardProps = {
  items: PendingRequest[];
  loading: boolean;
  busyId: string | null;
  onApproveCompletion: (id: string) => void;
  onReturnCompletion: (id: string) => void;
  onResolveRedemption: (id: string, fulfil: boolean) => void;
};

export function PendingRequestsCard({
  items,
  loading,
  busyId,
  onApproveCompletion,
  onReturnCompletion,
  onResolveRedemption,
}: PendingRequestsCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ListChecks size={22} color="#FFFFFF" weight="bold" />
        <Text style={styles.title}>{t('parent.pendingTitle')}</Text>
      </View>
      <Text style={styles.body}>{t('parent.pendingBody')}</Text>

      {loading ? (
        <ActivityIndicator color="#FFFFFF" style={styles.loader} />
      ) : items.length === 0 ? (
        <Text style={styles.empty}>{t('parent.pendingEmpty')}</Text>
      ) : (
        <View style={styles.list}>
          {items.map((item) => {
            const busy = busyId === item.id;
            if (item.kind === 'completion') {
              const Icon = resolveIcon(item.icon);
              const title = lang === 'he' ? item.taskTitleHe : item.taskTitleEn;
              return (
                <View key={item.id} style={styles.item}>
                  <View style={styles.itemTop}>
                    <Icon size={22} color={parentTheme.colors.primary} weight="fill" />
                    <View style={styles.itemText}>
                      <Text style={styles.itemTitle}>{title}</Text>
                      <Text style={styles.itemMeta}>
                        {item.childName} · {t('parent.stars', { count: item.coins })}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.actions}>
                    <ParentButton
                      label={t('parent.approve')}
                      disabled={busy}
                      onPress={() => onApproveCompletion(item.id)}
                      style={styles.actionBtn}
                    />
                    <ParentButton
                      label={t('parent.return')}
                      variant="secondary"
                      disabled={busy}
                      onPress={() => onReturnCompletion(item.id)}
                      style={styles.actionBtn}
                    />
                  </View>
                </View>
              );
            }

            const Icon = resolveIcon(item.icon);
            return (
              <View key={item.id} style={styles.item}>
                <View style={styles.itemTop}>
                  <Icon size={22} color={parentTheme.colors.primary} weight="fill" />
                  <View style={styles.itemText}>
                    <Text style={styles.itemTitle}>{item.rewardTitle}</Text>
                    <Text style={styles.itemMeta}>
                      {item.childName} · {t('parent.stars', { count: item.cost })}
                    </Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  <ParentButton
                    label={t('parent.fulfilil')}
                    disabled={busy}
                    onPress={() => onResolveRedemption(item.id, true)}
                    style={styles.actionBtn}
                  />
                  <ParentButton
                    label={t('parent.decline')}
                    variant="secondary"
                    disabled={busy}
                    onPress={() => onResolveRedemption(item.id, false)}
                    style={styles.actionBtn}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <CheckCircle size={16} color="#FFFFFF" weight="fill" />
          <Text style={styles.legendText}>{t('parent.approve')}</Text>
        </View>
        <View style={styles.legendItem}>
          <ArrowUUpLeft size={16} color="#FFFFFF" weight="bold" />
          <Text style={styles.legendText}>{t('parent.return')}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: parentTheme.colors.primary,
    borderRadius: parentTheme.radii.md,
    padding: parentTheme.spacing.lg,
    gap: parentTheme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: parentTheme.spacing.sm,
  },
  title: {
    color: '#FFFFFF',
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
    textAlign: 'start',
  },
  body: {
    color: 'rgba(255,255,255,0.85)',
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    textAlign: 'start',
  },
  loader: {
    marginVertical: parentTheme.spacing.md,
  },
  empty: {
    color: 'rgba(255,255,255,0.9)',
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    textAlign: 'start',
  },
  list: {
    gap: parentTheme.spacing.sm,
  },
  item: {
    backgroundColor: '#FFFFFF',
    borderRadius: parentTheme.radii.sm,
    padding: parentTheme.spacing.md,
    gap: parentTheme.spacing.sm,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: parentTheme.spacing.sm,
  },
  itemText: {
    flex: 1,
  },
  itemTitle: {
    color: parentTheme.colors.text,
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    textAlign: 'start',
  },
  itemMeta: {
    marginTop: 2,
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    textAlign: 'start',
  },
  actions: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 40,
    paddingVertical: parentTheme.spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    gap: parentTheme.spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    color: 'rgba(255,255,255,0.85)',
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
  },
});
