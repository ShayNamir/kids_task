import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ChildPicker,
  DayOfWeekPicker,
  FieldLabel,
  IconPicker,
  ParentScreenHeader,
  StarPicker,
  parentFormStyles,
} from '../../../components/parent';
import { CoinBadge, KidCard, ParentButton } from '../../../components/ui';
import { taskTemplates } from '../../../data/taskTemplates';
import { useParentTasks } from '../../../hooks/useParentTasks';
import { resolveIcon, TASK_ICON_OPTIONS } from '../../../lib/icons';
import { useChildrenStore } from '../../../stores/childrenStore';
import { kidTheme, parentTheme } from '../../../theme/tokens';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export default function ParentNewTaskScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';
  const params = useLocalSearchParams<{ editId?: string; assignmentId?: string }>();
  const children = useChildrenStore((state) => state.children);
  const { tasks, createTask, updateTask } = useParentTasks();

  const editing = useMemo(() => {
    if (!params.editId) {
      return null;
    }
    return (
      tasks.find(
        (task) =>
          task.id === params.editId &&
          (!params.assignmentId || task.assignmentId === params.assignmentId),
      ) ?? null
    );
  }, [params.editId, params.assignmentId, tasks]);

  const [mode, setMode] = useState<'template' | 'custom'>('template');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    taskTemplates[0]?.id ?? null,
  );
  const [titleHe, setTitleHe] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [icon, setIcon] = useState<string>('House');
  const [coins, setCoins] = useState(5);
  const [childId, setChildId] = useState<string | null>(children[0]?.id ?? null);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(ALL_DAYS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) {
      return;
    }
    setMode('custom');
    setTitleHe(editing.titleHe);
    setTitleEn(editing.titleEn);
    setIcon(editing.icon ?? 'House');
    setCoins(editing.coins);
    setChildId(editing.childId);
    setDaysOfWeek(editing.daysOfWeek.length ? editing.daysOfWeek : ALL_DAYS);
  }, [editing]);

  useEffect(() => {
    if (!childId && children[0]) {
      setChildId(children[0].id);
    }
  }, [children, childId]);

  const preview = useMemo(() => {
    if (mode === 'template' && selectedTemplateId) {
      const template = taskTemplates.find((item) => item.id === selectedTemplateId);
      if (template) {
        return {
          title: template.title[lang],
          icon: template.icon,
          coins: template.coins,
        };
      }
    }
    return {
      title: (lang === 'he' ? titleHe : titleEn) || t('parent.taskPreviewFallback'),
      icon,
      coins,
    };
  }, [mode, selectedTemplateId, titleHe, titleEn, icon, coins, lang, t]);

  const canSave =
    Boolean(childId) &&
    daysOfWeek.length > 0 &&
    (mode === 'template'
      ? Boolean(selectedTemplateId)
      : titleHe.trim().length > 1 && titleEn.trim().length > 1);

  async function onSave() {
    if (!childId || !canSave) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let payload = {
        titleHe,
        titleEn,
        icon,
        coins,
        childId,
        daysOfWeek,
      };
      if (mode === 'template' && selectedTemplateId && !editing) {
        const template = taskTemplates.find((item) => item.id === selectedTemplateId);
        if (!template) {
          throw new Error('Template missing');
        }
        payload = {
          titleHe: template.title.he,
          titleEn: template.title.en,
          icon: template.icon,
          coins: template.coins,
          childId,
          daysOfWeek,
        };
      }
      if (editing) {
        await updateTask({
          taskId: editing.id,
          assignmentId: editing.assignmentId,
          ...payload,
        });
      } else {
        await createTask(payload);
      }
      router.back();
    } catch {
      setError(t('parent.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={parentFormStyles.safe}>
      <ScrollView contentContainerStyle={parentFormStyles.content}>
        <ParentScreenHeader
          title={editing ? t('parent.editTaskTitle') : t('parent.newTaskTitle')}
          subtitle={t('parent.newTaskBody')}
        />

        {!editing ? (
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => setMode('template')}
              style={[styles.modeChip, mode === 'template' ? styles.modeChipActive : null]}
            >
              <Text
                style={[
                  styles.modeLabel,
                  mode === 'template' ? styles.modeLabelActive : null,
                ]}
              >
                {t('parent.fromTemplate')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('custom')}
              style={[styles.modeChip, mode === 'custom' ? styles.modeChipActive : null]}
            >
              <Text
                style={[styles.modeLabel, mode === 'custom' ? styles.modeLabelActive : null]}
              >
                {t('parent.customTask')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {mode === 'template' && !editing ? (
          <View style={styles.templateList}>
            {taskTemplates.map((template) => {
              const active = selectedTemplateId === template.id;
              return (
                <Pressable
                  key={template.id}
                  onPress={() => setSelectedTemplateId(template.id)}
                  style={[styles.template, active ? styles.templateActive : null]}
                >
                  <Text style={styles.templateTitle}>{template.title[lang]}</Text>
                  <Text style={styles.templateMeta}>
                    {t(`categories.${template.category}`)} ·{' '}
                    {t('parent.stars', { count: template.coins })}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={parentFormStyles.section}>
            <FieldLabel label={t('parent.taskTitleHe')} />
            <TextInput style={parentFormStyles.input} value={titleHe} onChangeText={setTitleHe} />
            <FieldLabel label={t('parent.taskTitleEn')} />
            <TextInput style={parentFormStyles.input} value={titleEn} onChangeText={setTitleEn} />
            <FieldLabel label={t('parent.taskIcon')} />
            <IconPicker options={TASK_ICON_OPTIONS} value={icon} onChange={setIcon} />
            <FieldLabel label={t('parent.taskStars')} />
            <StarPicker value={coins} onChange={setCoins} />
          </View>
        )}

        <View style={parentFormStyles.section}>
          <FieldLabel label={t('parent.assignChild')} />
          <ChildPicker children={children} value={childId} onChange={setChildId} />
          <FieldLabel label={t('parent.daysOfWeek')} />
          <DayOfWeekPicker value={daysOfWeek} onChange={setDaysOfWeek} />
        </View>

        <View style={styles.preview}>
          <Text style={styles.previewLabel}>{t('parent.kidPreview')}</Text>
          <KidCard
            title={preview.title}
            subtitle={t('parent.stars', { count: preview.coins })}
            icon={resolveIcon(preview.icon)}
            trailing={<CoinBadge value={preview.coins} />}
          />
        </View>

        {error ? <Text style={parentFormStyles.error}>{error}</Text> : null}
        <ParentButton
          label={busy ? t('common.loading') : t('parent.save')}
          disabled={!canSave || busy}
          onPress={() => {
            void onSave();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
  },
  modeChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  modeLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
  },
  modeLabelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
  templateList: {
    gap: parentTheme.spacing.sm,
  },
  template: {
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    borderRadius: parentTheme.radii.md,
    backgroundColor: parentTheme.colors.surface,
    padding: parentTheme.spacing.md,
  },
  templateActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  templateTitle: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  templateMeta: {
    marginTop: 4,
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
  preview: {
    gap: parentTheme.spacing.sm,
    padding: parentTheme.spacing.md,
    borderRadius: parentTheme.radii.md,
    backgroundColor: kidTheme.colors.background,
    borderWidth: 1,
    borderColor: kidTheme.colors.border,
  },
  previewLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
});
