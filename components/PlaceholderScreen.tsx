import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { parentTheme } from '../theme/tokens';

type PlaceholderScreenProps = {
  titleKey: string;
};

export function PlaceholderScreen({ titleKey }: PlaceholderScreenProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{t(titleKey)}</Text>
      <Text style={styles.body}>{t('common.comingSoon')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: parentTheme.spacing.xl,
    backgroundColor: parentTheme.colors.background,
    gap: parentTheme.spacing.sm,
  },
  title: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.title,
    color: parentTheme.colors.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
    textAlign: 'center',
  },
});
