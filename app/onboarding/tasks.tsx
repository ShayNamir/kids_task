import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle, Star } from 'phosphor-react-native';

import { KidButton } from '../../components/ui';
import { taskTemplates } from '../../data/taskTemplates';
import { familyApi } from '../../lib/familyApi';
import { useAuthStore } from '../../stores/authStore';
import { useChildrenStore } from '../../stores/childrenStore';
import { useFamilyStore } from '../../stores/familyStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { kidTheme } from '../../theme/tokens';

export default function OnboardingTasksScreen() {
  const { t, i18n } = useTranslation();
  const draft = useOnboardingStore();
  const user = useAuthStore((state) => state.user);
  const refreshFamily = useFamilyStore((state) => state.refresh);
  const setOnboardingComplete = useFamilyStore((state) => state.setOnboardingComplete);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const resetDraft = useOnboardingStore((state) => state.reset);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('onboarding.tasksTitle')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.tasksBody')}</Text>
        <View style={styles.list}>
          {taskTemplates.map((task) => {
            const selected = draft.selectedTaskIds.includes(task.id);
            return (
              <Pressable
                key={task.id}
                accessibilityRole="button"
                onPress={() => draft.toggleTask(task.id)}
                style={[styles.task, selected ? styles.taskSelected : null]}
              >
                <View style={styles.taskText}>
                  <Text style={styles.taskTitle}>{task.title[lang]}</Text>
                  <Text style={styles.taskMeta}>
                    {t(`categories.${task.category}`)} · {task.coins}
                  </Text>
                </View>
                {selected ? (
                  <CheckCircle size={28} color={kidTheme.colors.success} weight="fill" />
                ) : (
                  <Star size={28} color={kidTheme.colors.coinText} weight="bold" />
                )}
              </Pressable>
            );
          })}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <KidButton
          label={busy ? t('common.loading') : t('onboarding.finish')}
          icon={CheckCircle}
          variant="success"
          disabled={draft.selectedTaskIds.length !== 3 || busy || !user}
          onPress={() => {
            void (async () => {
              if (!user) {
                return;
              }
              try {
                setBusy(true);
                setError(null);
                await familyApi.createFamilyWithPin({
                  familyName: draft.familyName,
                  displayName: draft.displayName,
                  pin: draft.pin,
                  userId: user.id,
                });
                await familyApi.createChildWithPet({
                  name: draft.childName,
                  age: draft.childAge,
                  avatar: draft.childAvatar,
                  petType: draft.petType,
                  petName: draft.petName,
                });
                await familyApi.completeOnboardingSeedTasks(draft.selectedTaskIds);
                await Promise.all([refreshFamily(), refreshChildren()]);
                setOnboardingComplete();
                resetDraft();
                router.replace('/');
              } catch {
                setError(t('onboarding.finishFailed'));
              } finally {
                setBusy(false);
              }
            })();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: kidTheme.colors.background },
  content: { padding: kidTheme.spacing.xl, gap: kidTheme.spacing.md, paddingBottom: 48 },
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
  list: { gap: kidTheme.spacing.sm },
  task: {
    minHeight: 64,
    borderRadius: kidTheme.radii.md,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    paddingHorizontal: kidTheme.spacing.lg,
    paddingVertical: kidTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: kidTheme.spacing.md,
  },
  taskSelected: {
    borderColor: kidTheme.colors.success,
    backgroundColor: kidTheme.colors.successLight,
  },
  taskText: { flex: 1 },
  taskTitle: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  taskMeta: {
    marginTop: 4,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  error: {
    color: kidTheme.colors.primary,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
  },
});
