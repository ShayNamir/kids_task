import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ListChecks } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApprovalToast } from '../../../components/kid/ApprovalToast';
import { CelebrationOverlay } from '../../../components/kid/CelebrationOverlay';
import { SmilingDragon } from '../../../components/pet/SmilingDragon';
import { CoinBadge, KidButton, ProgressBar } from '../../../components/ui';
import { useFeedback } from '../../../hooks/useFeedback';
import { useKidData } from '../../../hooks/useKidData';
import { kidTheme } from '../../../theme/tokens';

function moodKey(happiness: number, sleeping: boolean): string {
  if (sleeping) {
    return 'kid.mood.sleeping';
  }
  if (happiness >= 80) {
    return 'kid.mood.thrilled';
  }
  if (happiness >= 55) {
    return 'kid.mood.happy';
  }
  if (happiness >= 30) {
    return 'kid.mood.okay';
  }
  return 'kid.mood.sleepy';
}

export default function KidHomeScreen() {
  const { t } = useTranslation();
  const { playFeedback } = useFeedback();
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const id = typeof childId === 'string' ? childId : childId?.[0] ?? '';
  const {
    child,
    waitingCount,
    loading,
    celebration,
    setCelebration,
    allSubmitted,
    sleeping,
    petFed,
    toast,
    hideToast,
  } = useKidData(id);
  const celebratedAllDone = useRef(false);
  const lastPetFed = useRef(false);

  useEffect(() => {
    if (allSubmitted && !celebratedAllDone.current) {
      celebratedAllDone.current = true;
      setCelebration('allDone');
      void playFeedback({ haptic: 'light', sound: 'cheer' });
    }
    if (!allSubmitted) {
      celebratedAllDone.current = false;
    }
  }, [allSubmitted, playFeedback, setCelebration]);

  useEffect(() => {
    if (celebration === 'levelUp') {
      void playFeedback({ haptic: 'medium', sound: 'cheer' });
    }
  }, [celebration, playFeedback]);

  useEffect(() => {
    if (petFed && !lastPetFed.current) {
      void playFeedback({ haptic: 'light', sound: 'heart' });
    }
    lastPetFed.current = petFed;
  }, [petFed, playFeedback]);

  if (loading && !child) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={kidTheme.colors.primary} size="large" />
      </View>
    );
  }

  if (!child) {
    return (
      <View style={styles.loading}>
        <Text style={styles.missing}>{t('kid.missingChild')}</Text>
      </View>
    );
  }

  const pet = child.pet;
  const happiness = (pet?.happiness ?? 0) / 100;
  const hunger = (pet?.hunger ?? 0) / 100;
  const stage = pet?.stage ?? 1;

  return (
    <SafeAreaView style={styles.safe}>
      <ApprovalToast
        visible={toast.visible}
        parentName={toast.parentName}
        stars={toast.stars}
        onHide={hideToast}
      />
      <CelebrationOverlay
        visible={celebration != null}
        kind={celebration}
        stage={stage}
        onClose={() => setCelebration(null)}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>
              {t('kid.home.greeting', { name: child.name })}
            </Text>
            <Text style={styles.petName}>
              {pet ? t('kid.home.withPet', { pet: pet.name }) : t('kid.home.noPet')}
            </Text>
          </View>
          <CoinBadge value={child.coins} />
        </View>

        <View style={styles.petBlock}>
          <SmilingDragon
            sleeping={sleeping}
            dancing={allSubmitted}
            showCrown={allSubmitted}
            showHeart={petFed}
            stage={stage}
          />
          <Text style={styles.mood}>{t(moodKey(pet?.happiness ?? 0, sleeping))}</Text>
          <Text style={styles.stage}>{t('kid.home.stage', { stage })}</Text>
        </View>

        <View style={styles.meters}>
          <Text style={styles.meterLabel}>{t('kid.home.happiness')}</Text>
          <ProgressBar progress={happiness} />
          <Text style={styles.meterLabel}>{t('kid.home.hunger')}</Text>
          <ProgressBar progress={hunger} />
        </View>

        <KidButton
          label={t('kid.home.tasksWaiting', { count: waitingCount })}
          icon={ListChecks}
          onPress={() => router.push(`/(kid)/${id}/tasks`)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: kidTheme.colors.background },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kidTheme.colors.background,
  },
  missing: {
    fontFamily: kidTheme.fonts.body,
    color: kidTheme.colors.textMuted,
  },
  content: {
    padding: kidTheme.spacing.xl,
    gap: kidTheme.spacing.lg,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: kidTheme.spacing.md,
  },
  headerText: { flex: 1 },
  greeting: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.title,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  petName: {
    marginTop: 4,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  petBlock: {
    alignItems: 'center',
    gap: kidTheme.spacing.sm,
  },
  mood: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.text,
    textAlign: 'center',
  },
  stage: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
    textAlign: 'center',
  },
  meters: { gap: kidTheme.spacing.sm },
  meterLabel: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
});
