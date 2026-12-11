import { useEffect, useMemo } from 'react';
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

import { CelebrationOverlay } from '../../../components/kid/CelebrationOverlay';
import { SmilingDragon } from '../../../components/pet/SmilingDragon';
import { CoinBadge, KidButton, ProgressBar } from '../../../components/ui';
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
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const id = typeof childId === 'string' ? childId : childId?.[0] ?? '';
  const {
    child,
    waitingCount,
    loading,
    celebration,
    setCelebration,
    allSubmitted,
  } = useKidData(id);

  const sleeping = useMemo(() => {
    const happiness = child?.pet?.happiness ?? 0;
    return happiness < 25;
  }, [child?.pet?.happiness]);

  useEffect(() => {
    if (allSubmitted) {
      setCelebration('allDone');
    }
  }, [allSubmitted, setCelebration]);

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

  return (
    <SafeAreaView style={styles.safe}>
      <CelebrationOverlay
        visible={celebration != null}
        kind={celebration}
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
          <SmilingDragon sleeping={sleeping} />
          {allSubmitted ? (
            <Text style={styles.crown}>{t('kid.home.crown')}</Text>
          ) : null}
          <Text style={styles.mood}>{t(moodKey(pet?.happiness ?? 0, sleeping))}</Text>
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
  crown: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.coinText,
  },
  mood: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.text,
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
