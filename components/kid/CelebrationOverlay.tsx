import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Crown, Sparkle } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';

import { Confetti } from '../ui';
import { SmilingDragon } from '../pet/SmilingDragon';
import { kidTheme } from '../../theme/tokens';

type CelebrationOverlayProps = {
  visible: boolean;
  kind: 'allDone' | 'levelUp' | null;
  stage?: number;
  onClose: () => void;
};

export function CelebrationOverlay({
  visible,
  kind,
  stage = 1,
  onClose,
}: CelebrationOverlayProps) {
  const { t } = useTranslation();
  if (!kind) {
    return null;
  }

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Confetti active={visible} />
        <View style={styles.card}>
          {kind === 'allDone' ? (
            <>
              <Crown size={56} color={kidTheme.colors.coin} weight="fill" />
              <SmilingDragon dancing showCrown stage={stage} size={160} />
            </>
          ) : (
            <>
              <Sparkle size={56} color={kidTheme.colors.primary} weight="fill" />
              <SmilingDragon stage={stage} size={180} showHeart />
            </>
          )}
          <Text style={styles.title}>
            {kind === 'allDone' ? t('kid.celebrate.allDone') : t('kid.celebrate.levelUp')}
          </Text>
          <Text style={styles.body}>
            {kind === 'allDone'
              ? t('kid.celebrate.allDoneBody')
              : t('kid.celebrate.levelUpBody')}
          </Text>
          <Text style={styles.tap}>{t('kid.celebrate.tapContinue')}</Text>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(65, 36, 2, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: kidTheme.spacing.xl,
  },
  card: {
    width: '100%',
    borderRadius: kidTheme.radii.lg,
    backgroundColor: kidTheme.colors.surface,
    padding: kidTheme.spacing.xl,
    alignItems: 'center',
    gap: kidTheme.spacing.md,
  },
  title: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.title,
    color: kidTheme.colors.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.textMuted,
    textAlign: 'center',
  },
  tap: {
    marginTop: kidTheme.spacing.sm,
    minHeight: 64,
    textAlignVertical: 'center',
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.primary,
  },
});
