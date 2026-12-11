import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChildProfile } from '../../types/models';
import { parentTheme } from '../../theme/tokens';

type ChildPickerProps = {
  children: ChildProfile[];
  value: string | null;
  onChange: (childId: string) => void;
};

export function ChildPicker({ children, value, onChange }: ChildPickerProps) {
  return (
    <View style={styles.row}>
      {children.map((child) => {
        const active = value === child.id;
        return (
          <Pressable
            key={child.id}
            accessibilityRole="button"
            onPress={() => onChange(child.id)}
            style={[styles.chip, active ? styles.chipActive : null]}
          >
            <Text style={[styles.label, active ? styles.labelActive : null]}>{child.name}</Text>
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
    justifyContent: 'center',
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
