import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { parentTheme } from '../../theme/tokens';

type ParentCardProps = {
  title: string;
  body?: string;
  style?: ViewStyle;
  children?: ReactNode;
};

export function ParentCard({ title, body, style, children }: ParentCardProps) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: parentTheme.colors.surface,
    borderColor: parentTheme.colors.border,
    borderWidth: 1,
    borderRadius: parentTheme.radii.md,
    padding: parentTheme.spacing.lg,
    gap: parentTheme.spacing.sm,
  },
  title: {
    color: parentTheme.colors.text,
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
  },
  body: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
  },
});
