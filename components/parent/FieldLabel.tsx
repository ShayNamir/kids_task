import { StyleSheet, Text } from 'react-native';

import { parentTheme } from '../../theme/tokens';

type FieldLabelProps = {
  label: string;
};

export function FieldLabel({ label }: FieldLabelProps) {
  return <Text style={styles.label}>{label}</Text>;
}

const styles = StyleSheet.create({
  label: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    marginBottom: parentTheme.spacing.xs,
    textAlign: 'start',
  },
});
