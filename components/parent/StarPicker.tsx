import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Star } from 'phosphor-react-native';

import { STAR_OPTIONS } from '../../lib/icons';
import { parentTheme } from '../../theme/tokens';

type StarPickerProps = {
  value: number;
  onChange: (stars: number) => void;
  options?: readonly number[];
};

export function StarPicker({
  value,
  onChange,
  options = STAR_OPTIONS,
}: StarPickerProps) {
  return (
    <View style={styles.row}>
      {options.map((stars) => {
        const active = value === stars;
        return (
          <Pressable
            key={stars}
            accessibilityRole="button"
            onPress={() => onChange(stars)}
            style={[styles.chip, active ? styles.chipActive : null]}
          >
            <Star
              size={16}
              weight="fill"
              color={active ? parentTheme.colors.primary : parentTheme.colors.textMuted}
            />
            <Text style={[styles.label, active ? styles.labelActive : null]}>{stars}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: parentTheme.spacing.sm,
  },
  chip: {
    minHeight: 40,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    paddingHorizontal: parentTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  label: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
  },
  labelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
});
