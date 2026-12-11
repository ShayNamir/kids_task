import { useMemo, useState } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Backspace } from 'phosphor-react-native';

import { parentTheme } from '../../theme/tokens';

const KEYS_LTR = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

/** Row-reversed so a mirrored RTL flex row still paints 1–9 left-to-right. */
const KEYS_RTL = ['3', '2', '1', '6', '5', '4', '9', '8', '7', 'back', '0', ''] as const;

type PinPadProps = {
  onComplete: (pin: string) => void;
  style?: ViewStyle;
};

export function PinPad({ onComplete, style }: PinPadProps) {
  const [digits, setDigits] = useState('');
  const keys = useMemo(
    () => (I18nManager.isRTL ? KEYS_RTL : KEYS_LTR),
    [],
  );

  function updateDigits(next: string) {
    setDigits(next);
    if (next.length === 4) {
      onComplete(next);
      setDigits('');
    }
  }

  function handleKey(key: (typeof KEYS_LTR)[number]) {
    if (key === '') {
      return;
    }
    if (key === 'back') {
      updateDigits(digits.slice(0, -1));
      return;
    }
    if (digits.length >= 4) {
      return;
    }
    updateDigits(`${digits}${key}`);
  }

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={[styles.dot, index < digits.length ? styles.dotFilled : null]}
          />
        ))}
      </View>
      <View style={styles.grid}>
        {keys.map((key, index) => {
          if (key === '') {
            return <View key={`empty-${index}`} style={styles.key} />;
          }
          return (
            <Pressable
              key={`${key}-${index}`}
              accessibilityRole="button"
              onPress={() => handleKey(key)}
              style={({ pressed }) => [styles.key, pressed ? styles.keyPressed : null]}
            >
              {key === 'back' ? (
                <Backspace size={24} color={parentTheme.colors.text} weight="bold" />
              ) : (
                <Text style={styles.keyLabel}>{key}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: parentTheme.spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    gap: parentTheme.spacing.md,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.background,
  },
  dotFilled: {
    backgroundColor: parentTheme.colors.primary,
    borderColor: parentTheme.colors.primary,
  },
  grid: {
    width: '100%',
    maxWidth: 280,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: parentTheme.spacing.sm,
  },
  key: {
    width: 72,
    height: 56,
    borderRadius: parentTheme.radii.md,
    backgroundColor: parentTheme.colors.surface,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: parentTheme.colors.primaryLight,
  },
  keyLabel: {
    color: parentTheme.colors.text,
    fontFamily: parentTheme.fonts.title,
    fontSize: 22,
  },
});
