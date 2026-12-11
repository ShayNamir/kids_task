import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FieldLabel,
  IconPicker,
  ParentScreenHeader,
  StarPicker,
  parentFormStyles,
} from '../../../components/parent';
import { ParentButton } from '../../../components/ui';
import { rewardTemplates } from '../../../data/rewardTemplates';
import { useParentRewards } from '../../../hooks/useParentRewards';
import { REWARD_ICON_OPTIONS, resolveIcon, STAR_OPTIONS } from '../../../lib/icons';
import type { FamilyReward } from '../../../types/parent';
import { parentTheme } from '../../../theme/tokens';

const COST_OPTIONS = [50, 60, 70, 80, 100, 300] as const;

export default function ParentRewardsScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('he') ? 'he' : 'en';
  const { rewards, loading, createReward, updateReward, deleteReward } = useParentRewards();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FamilyReward | null>(null);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState<string>('Gift');
  const [cost, setCost] = useState(50);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) {
      return;
    }
    setTitle(editing.title);
    setIcon(editing.icon ?? 'Gift');
    setCost(editing.cost);
    setShowForm(true);
  }, [editing]);

  function resetForm() {
    setEditing(null);
    setTitle('');
    setIcon('Gift');
    setCost(50);
    setShowForm(false);
    setError(null);
  }

  async function onSave() {
    if (title.trim().length < 2) {
      setError(t('parent.rewardTitleRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await updateReward({
          rewardId: editing.id,
          title,
          icon,
          cost,
        });
      } else {
        await createReward({ title, icon, cost });
      }
      resetForm();
    } catch {
      setError(t('parent.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  function applyTemplate(templateId: string) {
    const template = rewardTemplates.find((item) => item.id === templateId);
    if (!template) {
      return;
    }
    setEditing(null);
    setTitle(template.title[lang]);
    setIcon(template.icon);
    setCost(template.cost);
    setShowForm(true);
  }

  return (
    <SafeAreaView style={parentFormStyles.safe}>
      <ScrollView contentContainerStyle={parentFormStyles.content}>
        <ParentScreenHeader title={t('parent.rewardsTitle')} subtitle={t('parent.rewardsBody')} />

        {loading ? (
          <ActivityIndicator color={parentTheme.colors.primary} />
        ) : rewards.length === 0 && !showForm ? (
          <Text style={styles.empty}>{t('parent.rewardsEmpty')}</Text>
        ) : (
          rewards.map((reward) => {
            const Icon = resolveIcon(reward.icon);
            return (
              <View key={reward.id} style={parentFormStyles.card}>
                <View style={styles.cardTop}>
                  <Icon size={22} color={parentTheme.colors.primary} weight="fill" />
                  <View style={styles.cardText}>
                    <Text style={parentFormStyles.cardTitle}>{reward.title}</Text>
                    <Text style={parentFormStyles.cardMeta}>
                      {t('parent.stars', { count: reward.cost })}
                    </Text>
                  </View>
                </View>
                <View style={parentFormStyles.rowActions}>
                  <ParentButton
                    label={t('parent.edit')}
                    variant="secondary"
                    style={styles.flexBtn}
                    onPress={() => setEditing(reward)}
                  />
                  <ParentButton
                    label={t('parent.delete')}
                    variant="secondary"
                    style={styles.flexBtn}
                    onPress={() => {
                      void deleteReward(reward.id);
                    }}
                  />
                </View>
              </View>
            );
          })
        )}

        {!showForm ? (
          <>
            <Text style={styles.sectionTitle}>{t('parent.fromTemplate')}</Text>
            <View style={styles.templateList}>
              {rewardTemplates.map((template) => (
                <Pressable
                  key={template.id}
                  onPress={() => applyTemplate(template.id)}
                  style={styles.template}
                >
                  <Text style={styles.templateTitle}>{template.title[lang]}</Text>
                  <Text style={styles.templateMeta}>
                    {t('parent.stars', { count: template.cost })}
                  </Text>
                </Pressable>
              ))}
            </View>
            <ParentButton
              label={t('parent.addReward')}
              onPress={() => {
                resetForm();
                setShowForm(true);
              }}
            />
          </>
        ) : (
          <View style={parentFormStyles.section}>
            <Text style={styles.sectionTitle}>
              {editing ? t('parent.editRewardTitle') : t('parent.newRewardTitle')}
            </Text>
            <FieldLabel label={t('parent.rewardTitle')} />
            <TextInput style={parentFormStyles.input} value={title} onChangeText={setTitle} />
            <FieldLabel label={t('parent.rewardIcon')} />
            <IconPicker options={REWARD_ICON_OPTIONS} value={icon} onChange={setIcon} />
            <FieldLabel label={t('parent.rewardCost')} />
            <StarPicker
              value={cost}
              onChange={setCost}
              options={[...COST_OPTIONS, ...STAR_OPTIONS].filter(
                (value, index, all) => all.indexOf(value) === index,
              )}
            />
            {error ? <Text style={parentFormStyles.error}>{error}</Text> : null}
            <View style={parentFormStyles.rowActions}>
              <ParentButton
                label={t('parent.cancel')}
                variant="secondary"
                style={styles.flexBtn}
                onPress={resetForm}
              />
              <ParentButton
                label={busy ? t('common.loading') : t('parent.save')}
                style={styles.flexBtn}
                disabled={busy}
                onPress={() => {
                  void onSave();
                }}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  sectionTitle: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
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
});
