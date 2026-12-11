import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Star } from 'phosphor-react-native';

import { kidTheme } from '../../theme/tokens';

type CoinBadgeProps = {
  value: number;
  style?: ViewStyle;
};

export function CoinBadge({ value, style }: CoinBadgeProps) {
  return (
    <View style={[styles.badge, style]}>
      <Star size={22} color={kidTheme.colors.coinText} weight="fill" />
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 40,
    paddingHorizontal: kidTheme.spacing.md,
    paddingVertical: kidTheme.spacing.sm,
    borderRadius: kidTheme.radii.lg,
    backgroundColor: kidTheme.colors.coin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.sm,
  },
  value: {
    color: kidTheme.colors.coinText,
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.body,
  },
});
