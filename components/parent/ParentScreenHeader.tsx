import type { ReactNode } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { router } from 'expo-router';

import { parentTheme } from '../../theme/tokens';

type ParentScreenHeaderProps = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  trailing?: ReactNode;
};

export function ParentScreenHeader({
  title,
  subtitle,
  showBack = true,
  trailing,
}: ParentScreenHeaderProps) {
  const BackIcon = I18nManager.isRTL ? CaretRight : CaretLeft;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.back}
          >
            <BackIcon size={24} color={parentTheme.colors.text} weight="bold" />
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
        <View style={styles.titles}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {trailing ?? <View style={styles.backSpacer} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: parentTheme.spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: parentTheme.spacing.sm,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: parentTheme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: parentTheme.colors.surface,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
  },
  backSpacer: {
    width: 40,
  },
  titles: {
    flex: 1,
  },
  title: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  subtitle: {
    marginTop: 2,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
});
