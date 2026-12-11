import { StyleSheet } from 'react-native';

import { parentTheme } from '../../theme/tokens';

export const parentFormStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: parentTheme.colors.background,
  },
  content: {
    padding: parentTheme.spacing.xl,
    paddingBottom: 64,
    gap: parentTheme.spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    borderRadius: parentTheme.radii.md,
    paddingHorizontal: parentTheme.spacing.md,
    paddingVertical: parentTheme.spacing.md,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
    minHeight: 48,
    backgroundColor: parentTheme.colors.background,
  },
  section: {
    gap: parentTheme.spacing.sm,
  },
  error: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    textAlign: 'start',
  },
  card: {
    backgroundColor: parentTheme.colors.surface,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    padding: parentTheme.spacing.md,
    gap: parentTheme.spacing.sm,
  },
  cardTitle: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  cardMeta: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
  rowActions: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
  },
});
