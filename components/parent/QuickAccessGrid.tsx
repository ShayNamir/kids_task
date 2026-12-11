import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Gift, ListChecks, Users } from 'phosphor-react-native';
import type { Icon } from 'phosphor-react-native';

import { parentTheme } from '../../theme/tokens';

const LINKS: Array<{ href: string; labelKey: string; icon: Icon }> = [
  { href: '/(parent)/tasks', labelKey: 'parent.navTasks', icon: ListChecks },
  { href: '/(parent)/rewards', labelKey: 'parent.navRewards', icon: Gift },
  { href: '/(parent)/children', labelKey: 'parent.navChildren', icon: Users },
];

export function QuickAccessGrid() {
  const { t } = useTranslation();

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{t('parent.quickAccess')}</Text>
      <View style={styles.grid}>
        {LINKS.map(({ href, labelKey, icon: IconComponent }) => (
          <Pressable
            key={href}
            accessibilityRole="button"
            onPress={() => router.push(href as '/(parent)/tasks')}
            style={({ pressed }) => [styles.tile, pressed ? styles.tilePressed : null]}
          >
            <View style={styles.iconWrap}>
              <IconComponent size={24} color={parentTheme.colors.primary} weight="bold" />
            </View>
            <Text style={styles.label}>{t(labelKey)}</Text>
          </Pressable>
        ))}
      </View>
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
  grid: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
  },
  tile: {
    flex: 1,
    minHeight: 88,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: parentTheme.spacing.sm,
    padding: parentTheme.spacing.md,
  },
  tilePressed: {
    backgroundColor: parentTheme.colors.primaryLight,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: parentTheme.radii.sm,
    backgroundColor: parentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.text,
    textAlign: 'center',
  },
});
