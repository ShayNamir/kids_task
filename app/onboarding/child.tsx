import { ScrollView, StyleSheet, Text, TextInput, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentButton, ParentCard } from '../../components/ui';
import { useOnboardingStore } from '../../stores/onboardingStore';
import type { ChildAvatar } from '../../types/models';
import { kidTheme, parentTheme } from '../../theme/tokens';

const AVATARS: ChildAvatar[] = ['fox', 'bear', 'owl', 'panda', 'unicorn', 'robot'];

export default function OnboardingChildScreen() {
  const { t } = useTranslation();
  const draft = useOnboardingStore();
  const canContinue = draft.childName.trim().length > 1 && draft.childAge >= 4 && draft.childAge <= 12;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <ParentCard title={t('onboarding.childTitle')} body={t('onboarding.childBody')}>
          <Text style={styles.label}>{t('onboarding.childName')}</Text>
          <TextInput
            style={styles.input}
            value={draft.childName}
            onChangeText={(childName) => draft.setChild({ childName })}
          />
          <Text style={styles.label}>{t('onboarding.childAge')}</Text>
          <TextInput
            keyboardType="number-pad"
            style={styles.input}
            value={String(draft.childAge)}
            onChangeText={(value) => {
              const age = Number(value.replace(/[^0-9]/g, '')) || 0;
              draft.setChild({ childAge: age });
            }}
          />
          <Text style={styles.label}>{t('onboarding.childAvatar')}</Text>
          <View style={styles.grid}>
            {AVATARS.map((avatar) => {
              const active = draft.childAvatar === avatar;
              return (
                <Pressable
                  key={avatar}
                  accessibilityRole="button"
                  onPress={() => draft.setChild({ childAvatar: avatar })}
                  style={[styles.avatar, active ? styles.avatarActive : null]}
                >
                  <Text style={styles.avatarLabel}>{t(`avatars.${avatar}`)}</Text>
                </Pressable>
              );
            })}
          </View>
          <ParentButton
            label={t('onboarding.next')}
            disabled={!canContinue}
            onPress={() => router.push('/onboarding/pet')}
          />
        </ParentCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: parentTheme.colors.background },
  content: { padding: parentTheme.spacing.xl },
  label: {
    color: parentTheme.colors.textMuted,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    marginBottom: parentTheme.spacing.xs,
    textAlign: 'start',
  },
  input: {
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    borderRadius: parentTheme.radii.md,
    paddingHorizontal: parentTheme.spacing.md,
    paddingVertical: parentTheme.spacing.md,
    marginBottom: parentTheme.spacing.md,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
    minHeight: 48,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: parentTheme.spacing.sm,
    marginBottom: parentTheme.spacing.lg,
  },
  avatar: {
    minWidth: 96,
    minHeight: 64,
    borderRadius: kidTheme.radii.sm,
    borderWidth: 2,
    borderColor: parentTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: parentTheme.spacing.md,
    backgroundColor: parentTheme.colors.surface,
  },
  avatarActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  avatarLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
  },
});
