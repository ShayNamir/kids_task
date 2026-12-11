import { Pressable, StyleSheet, View } from 'react-native';

import { resolveIcon } from '../../lib/icons';
import { parentTheme } from '../../theme/tokens';

type IconPickerProps = {
  options: readonly string[];
  value: string;
  onChange: (icon: string) => void;
};

export function IconPicker({ options, value, onChange }: IconPickerProps) {
  return (
    <View style={styles.grid}>
      {options.map((name) => {
        const Icon = resolveIcon(name);
        const active = value === name;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            onPress={() => onChange(name)}
            style={[styles.cell, active ? styles.cellActive : null]}
          >
            <Icon
              size={22}
              weight="fill"
              color={active ? parentTheme.colors.primary : parentTheme.colors.textMuted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: parentTheme.spacing.sm,
  },
  cell: {
    width: 44,
    height: 44,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
});
