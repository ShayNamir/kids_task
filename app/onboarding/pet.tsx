import { ScrollView, StyleSheet, Text, TextInput, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Cat, Dog, Fire, Rabbit } from 'phosphor-react-native';

import { KidButton } from '../../components/ui';
import { useOnboardingStore } from '../../stores/onboardingStore';
import type { PetType } from '../../types/models';
import { kidTheme } from '../../theme/tokens';

const PETS: Array<{ type: PetType; icon: typeof Rabbit }> = [
  { type: 'bunny', icon: Rabbit },
  { type: 'puppy', icon: Dog },
  { type: 'kitten', icon: Cat },
  { type: 'dragon', icon: Fire },
];

export default function OnboardingPetScreen() {
  const { t } = useTranslation();
  const draft = useOnboardingStore();
  const canContinue = draft.petName.trim().length > 1;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('onboarding.petTitle')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.petBody')}</Text>
        <View style={styles.grid}>
          {PETS.map(({ type, icon: Icon }) => {
            const active = draft.petType === type;
            return (
              <Pressable
                key={type}
                accessibilityRole="button"
                onPress={() => draft.setPet({ petType: type })}
                style={[styles.pet, active ? styles.petActive : null]}
              >
                <Icon
                  size={36}
                  weight="fill"
                  color={active ? kidTheme.colors.primaryText : kidTheme.colors.pet}
                />
                <Text style={[styles.petLabel, active ? styles.petLabelActive : null]}>
                  {t(`pets.${type}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.label}>{t('onboarding.petName')}</Text>
        <TextInput
          style={styles.input}
          value={draft.petName}
          onChangeText={(petName) => draft.setPet({ petName })}
        />
        <KidButton
          label={t('onboarding.next')}
          icon={Rabbit}
          disabled={!canContinue}
          onPress={() => router.push('/onboarding/tasks')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: kidTheme.colors.background },
  content: { padding: kidTheme.spacing.xl, gap: kidTheme.spacing.md },
  title: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.title,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  subtitle: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: kidTheme.spacing.md,
  },
  pet: {
    width: '46%',
    minHeight: 96,
    borderRadius: kidTheme.radii.md,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: kidTheme.spacing.sm,
    padding: kidTheme.spacing.md,
  },
  petActive: {
    backgroundColor: kidTheme.colors.primary,
    borderColor: kidTheme.colors.primary,
  },
  petLabel: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.text,
  },
  petLabelActive: {
    color: kidTheme.colors.primaryText,
  },
  label: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  input: {
    minHeight: 64,
    borderRadius: kidTheme.radii.md,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    paddingHorizontal: kidTheme.spacing.lg,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
});
