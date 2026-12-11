import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { parentTheme } from '../../theme/tokens';

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

type DayOfWeekPickerProps = {
  value: number[];
  onChange: (days: number[]) => void;
};

export function DayOfWeekPicker({ value, onChange }: DayOfWeekPickerProps) {
  const { t } = useTranslation();

  function toggle(day: number) {
    if (value.includes(day)) {
      onChange(value.filter((item) => item !== day));
      return;
    }
    onChange([...value, day].sort((a, b) => a - b));
  }

  return (
    <View style={styles.row}>
      {DAYS.map((day) => {
        const active = value.includes(day);
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            onPress={() => toggle(day)}
            style={[styles.day, active ? styles.dayActive : null]}
          >
            <Text style={[styles.label, active ? styles.labelActive : null]}>
              {t(`parent.daysShort.${day}`)}
            </Text>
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
  day: {
    minWidth: 40,
    height: 40,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: parentTheme.spacing.sm,
  },
  dayActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  label: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
  },
  labelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
});
