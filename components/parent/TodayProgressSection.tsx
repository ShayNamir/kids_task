import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { ChildTodayProgress } from '../../types/parent';
import { parentTheme } from '../../theme/tokens';
import { ParentProgressBar } from './ParentProgressBar';

type TodayProgressSectionProps = {
  items: ChildTodayProgress[];
};

export function TodayProgressSection({ items }: TodayProgressSectionProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{t('parent.todayTitle')}</Text>
      {items.length === 0 ? (
        <Text style={styles.empty}>{t('parent.todayEmpty')}</Text>
      ) : (
        <View style={styles.list}>
          {items.map((item) => {
            const progress = item.total === 0 ? 0 : item.done / item.total;
            return (
              <View key={item.childId} style={styles.row}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{item.childName}</Text>
                  <Text style={styles.count}>
                    {t('parent.progressOf', { done: item.done, total: item.total })}
                  </Text>
                </View>
                <ParentProgressBar progress={progress} />
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: parentTheme.spacing.md,
  },
  title: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  empty: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
  list: {
    gap: parentTheme.spacing.md,
  },
  row: {
    backgroundColor: parentTheme.colors.surface,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    padding: parentTheme.spacing.md,
    gap: parentTheme.spacing.sm,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: parentTheme.spacing.sm,
  },
  name: {
    flex: 1,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  count: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
  },
});
