import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { Icon } from 'phosphor-react-native';

import { kidTheme } from '../../theme/tokens';

type KidCardProps = {
  title: string;
  subtitle?: string;
  icon: Icon;
  style?: ViewStyle;
  trailing?: ReactNode;
};

export function KidCard({
  title,
  subtitle,
  icon: IconComponent,
  style,
  trailing,
}: KidCardProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.iconWrap}>
        <IconComponent size={28} color={kidTheme.colors.primary} weight="fill" />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: kidTheme.colors.surface,
    borderColor: kidTheme.colors.border,
    borderWidth: 2,
    borderRadius: kidTheme.radii.md,
    padding: kidTheme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.md,
    minHeight: 72,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: kidTheme.radii.sm,
    backgroundColor: kidTheme.colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    color: kidTheme.colors.text,
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.subtitle,
  },
  subtitle: {
    marginTop: kidTheme.spacing.xs,
    color: kidTheme.colors.textMuted,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
  },
  trailing: {
    marginStart: kidTheme.spacing.sm,
  },
});
