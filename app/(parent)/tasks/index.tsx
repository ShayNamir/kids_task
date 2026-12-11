import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Plus } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentScreenHeader, parentFormStyles } from '../../../components/parent';
import { ParentButton } from '../../../components/ui';
import { useParentTasks } from '../../../hooks/useParentTasks';
import { resolveIcon } from '../../../lib/icons';
import { useChildrenStore } from '../../../stores/childrenStore';
import { parentTheme } from '../../../theme/tokens';

export default function ParentTasksScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';
  const children = useChildrenStore((state) => state.children);
  const { tasks, loading, deleteTask } = useParentTasks();
  const [filterChildId, setFilterChildId] = useState<string | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filterChildId === 'all') {
      return tasks;
    }
    return tasks.filter((task) => task.childId === filterChildId);
  }, [tasks, filterChildId]);

  const childName = (childId: string) =>
    children.find((child) => child.id === childId)?.name ?? childId;

  return (
    <SafeAreaView style={parentFormStyles.safe}>
      <ScrollView contentContainerStyle={parentFormStyles.content}>
        <ParentScreenHeader
          title={t('parent.tasksTitle')}
          subtitle={t('parent.tasksBody')}
          trailing={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(parent)/tasks/new')}
              style={styles.addBtn}
            >
              <Plus size={22} color={parentTheme.colors.primary} weight="bold" />
            </Pressable>
          }
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Pressable
            onPress={() => setFilterChildId('all')}
            style={[styles.filter, filterChildId === 'all' ? styles.filterActive : null]}
          >
            <Text
              style={[
                styles.filterLabel,
                filterChildId === 'all' ? styles.filterLabelActive : null,
              ]}
            >
              {t('parent.allChildren')}
            </Text>
          </Pressable>
          {children.map((child) => (
            <Pressable
              key={child.id}
              onPress={() => setFilterChildId(child.id)}
              style={[styles.filter, filterChildId === child.id ? styles.filterActive : null]}
            >
              <Text
                style={[
                  styles.filterLabel,
                  filterChildId === child.id ? styles.filterLabelActive : null,
                ]}
              >
                {child.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={parentTheme.colors.primary} />
        ) : filtered.length === 0 ? (
          <Text style={styles.empty}>{t('parent.tasksEmpty')}</Text>
        ) : (
          filtered.map((task) => {
            const Icon = resolveIcon(task.icon);
            const title = lang === 'he' ? task.titleHe : task.titleEn;
            return (
              <View key={`${task.id}-${task.assignmentId}`} style={parentFormStyles.card}>
                <View style={styles.cardTop}>
                  <Icon size={22} color={parentTheme.colors.primary} weight="fill" />
                  <View style={styles.cardText}>
                    <Text style={parentFormStyles.cardTitle}>{title}</Text>
                    <Text style={parentFormStyles.cardMeta}>
                      {childName(task.childId)} · {t('parent.stars', { count: task.coins })}
                    </Text>
                  </View>
                </View>
                <View style={parentFormStyles.rowActions}>
                  <ParentButton
                    label={t('parent.edit')}
                    variant="secondary"
                    style={styles.flexBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/(parent)/tasks/new',
                        params: { editId: task.id, assignmentId: task.assignmentId },
                      })
                    }
                  />
                  <ParentButton
                    label={t('parent.delete')}
                    variant="secondary"
                    disabled={busyId === task.id}
                    style={styles.flexBtn}
                    onPress={() => {
                      void (async () => {
                        setBusyId(task.id);
                        try {
                          await deleteTask(task.id);
                        } finally {
                          setBusyId(null);
                        }
                      })();
                    }}
                  />
                </View>
              </View>
            );
          })
        )}

        <ParentButton
          label={t('parent.addTask')}
          onPress={() => router.push('/(parent)/tasks/new')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: parentTheme.radii.md,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: {
    gap: parentTheme.spacing.sm,
    paddingBottom: parentTheme.spacing.sm,
  },
  filter: {
    minHeight: 36,
    paddingHorizontal: parentTheme.spacing.md,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    justifyContent: 'center',
  },
  filterActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  filterLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
  },
  filterLabelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
  empty: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: parentTheme.spacing.sm,
  },
  cardText: {
    flex: 1,
  },
  flexBtn: {
    flex: 1,
  },
});
