import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { parentTheme } from '../../theme/tokens';

type ParentButtonVariant = 'primary' | 'secondary';

type ParentButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ParentButtonVariant;
  style?: ViewStyle;
  disabled?: boolean;
};

export function ParentButton({
  label,
  onPress,
  variant = 'primary',
  style,
  disabled = false,
}: ParentButtonProps) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.primary : styles.secondary,
        { opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: parentTheme.radii.md,
    paddingHorizontal: parentTheme.spacing.lg,
    paddingVertical: parentTheme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: parentTheme.colors.primary,
  },
  secondary: {
    backgroundColor: parentTheme.colors.primaryLight,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
  },
  label: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
  },
  primaryLabel: {
    color: '#FFFFFF',
  },
  secondaryLabel: {
    color: parentTheme.colors.primary,
  },
});
