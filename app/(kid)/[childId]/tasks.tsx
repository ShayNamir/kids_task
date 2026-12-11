import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  I18nManager,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, SpeakerHigh } from 'phosphor-react-native';
import * as Speech from 'expo-speech';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApprovalToast } from '../../../components/kid/ApprovalToast';
import { CelebrationOverlay } from '../../../components/kid/CelebrationOverlay';
import { TaskIcon } from '../../../components/kid/TaskIcon';
import { Confetti, KidButton, ProgressBar } from '../../../components/ui';
import { useFeedback } from '../../../hooks/useFeedback';
import { useKidData } from '../../../hooks/useKidData';
import { kidApi } from '../../../lib/kidApi';
import type { KidTodayTask } from '../../../types/kid';
import { kidTheme } from '../../../theme/tokens';

export default function KidTasksScreen() {
  const { t, i18n } = useTranslation();
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const id = typeof childId === 'string' ? childId : childId?.[0] ?? '';
  const { playFeedback } = useFeedback();
  const {
    tasks,
    loading,
    doneCount,
    allSubmitted,
    celebration,
    setCelebration,
    toast,
    hideToast,
    child,
    reload,
    setTasks,
  } = useKidData(id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confetti, setConfetti] = useState(false);
  const [busy, setBusy] = useState(false);
  const celebratedAllDone = useRef(false);
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';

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

  const ordered = useMemo(() => {
    const active = tasks.filter((task) => task.status === 'todo' || task.status === 'pending');
    const done = tasks.filter((task) => task.status === 'approved');
    return [...active, ...done];
  }, [tasks]);

  const selected = ordered.find((task) => task.assignmentId === selectedId) ?? null;
  const progress = tasks.length === 0 ? 0 : doneCount / tasks.length;

  function speakTask(task: KidTodayTask) {
    const title = lang === 'he' ? task.titleHe : task.titleEn;
    Speech.stop();
    Speech.speak(title, { language: lang === 'he' ? 'he-IL' : 'en-US', rate: 0.9 });
  }

  async function markDone(task: KidTodayTask) {
    if (task.status !== 'todo' || busy) {
      return;
    }
    try {
      setBusy(true);
      await kidApi.submitCompletion(task.assignmentId);
      setTasks((current) =>
        current.map((item) =>
          item.assignmentId === task.assignmentId
            ? { ...item, status: 'pending' }
            : item,
        ),
      );
      setConfetti(true);
      await playFeedback({ haptic: 'light', sound: 'ding' });
      setTimeout(() => setConfetti(false), 1500);
      await reload(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading && tasks.length === 0) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={kidTheme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ApprovalToast
        visible={toast.visible}
        parentName={toast.parentName}
        stars={toast.stars}
        onHide={hideToast}
      />
      <Confetti active={confetti} />
      <CelebrationOverlay
        visible={celebration != null}
        kind={celebration}
        stage={child?.pet?.stage ?? 1}
        onClose={() => setCelebration(null)}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('kid.tasks.title')}</Text>
        <Text style={styles.counter}>
          {t('kid.tasks.counter', { done: doneCount, total: tasks.length })}
        </Text>
        <ProgressBar progress={progress} />

        <View style={styles.list}>
          {ordered.map((task) => {
            const title = lang === 'he' ? task.titleHe : task.titleEn;
            const approved = task.status === 'approved';
            const pending = task.status === 'pending';
            const selected = task.assignmentId === selectedId;
            return (
              <Pressable
                key={task.assignmentId}
                accessibilityRole="button"
                onPress={() => {
                  if (task.status === 'todo') {
                    setSelectedId(task.assignmentId);
                  }
                }}
                style={[
                  styles.card,
                  approved ? styles.cardApproved : null,
                  selected ? styles.cardSelected : null,
                ]}
              >
                <View style={styles.iconWrap}>
                  <TaskIcon name={task.icon} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{title}</Text>
                  {pending ? (
                    <View style={styles.statusRow}>
                      <Clock size={18} color={kidTheme.colors.textMuted} weight="bold" />
                      <Text style={styles.statusText}>{t('kid.tasks.waitingApproval')}</Text>
                    </View>
                  ) : approved ? (
                    <View style={styles.statusRow}>
                      <CheckCircle size={18} color={kidTheme.colors.success} weight="fill" />
                      <Text style={styles.statusText}>{t('kid.tasks.approved')}</Text>
                    </View>
                  ) : (
                    <Text style={styles.stars}>
                      {t('kid.tasks.stars', { count: task.coins })}
                    </Text>
                  )}
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => speakTask(task)}
                  style={styles.speaker}
                >
                  <SpeakerHigh
                    size={26}
                    color={kidTheme.colors.primary}
                    weight="bold"
                    style={I18nManager.isRTL ? styles.mirrored : undefined}
                  />
                </Pressable>
              </Pressable>
            );
          })}
        </View>

        {selected && selected.status === 'todo' ? (
          <KidButton
            label={t('kid.tasks.iDidIt')}
            icon={CheckCircle}
            variant="success"
            disabled={busy}
            onPress={() => {
              void markDone(selected);
            }}
          />
        ) : null}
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
  content: {
    padding: kidTheme.spacing.xl,
    gap: kidTheme.spacing.md,
    paddingBottom: 48,
  },
  title: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.title,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  counter: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  list: { gap: kidTheme.spacing.sm, marginTop: kidTheme.spacing.sm },
  card: {
    minHeight: 72,
    borderRadius: kidTheme.radii.md,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    padding: kidTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.md,
  },
  cardApproved: {
    backgroundColor: kidTheme.colors.successLight,
    borderColor: kidTheme.colors.success,
  },
  cardSelected: {
    borderColor: kidTheme.colors.primary,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: kidTheme.radii.sm,
    backgroundColor: kidTheme.colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  stars: {
    marginTop: 4,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.coinText,
    textAlign: 'start',
  },
  statusRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
  },
  speaker: {
    minWidth: 64,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
});
