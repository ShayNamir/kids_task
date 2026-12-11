import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { Icon } from 'phosphor-react-native';

import { useFeedback } from '../../hooks/useFeedback';
import { kidTheme } from '../../theme/tokens';

type KidButtonVariant = 'primary' | 'success';

type KidButtonProps = {
  label: string;
  icon: Icon;
  onPress: () => void;
  variant?: KidButtonVariant;
  style?: ViewStyle;
  disabled?: boolean;
};

export function KidButton({
  label,
  icon: IconComponent,
  onPress,
  variant = 'primary',
  style,
  disabled = false,
}: KidButtonProps) {
  const { playFeedback } = useFeedback();
  const backgroundColor =
    variant === 'success' ? kidTheme.colors.success : kidTheme.colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        void playFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, opacity: disabled ? 0.5 : pressed ? 0.9 : 1 },
        style,
      ]}
    >
      <View style={styles.content}>
        <IconComponent
          size={28}
          color={kidTheme.colors.primaryText}
          weight="bold"
        />
        <Text style={styles.label}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 64,
    minHeight: 64,
    borderRadius: kidTheme.radii.lg,
    paddingHorizontal: kidTheme.spacing.xl,
    paddingVertical: kidTheme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.sm,
  },
  label: {
    color: kidTheme.colors.primaryText,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
  },
});
