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
import { PawPrint, UserCircle } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FieldLabel, ParentScreenHeader, parentFormStyles } from '../../../components/parent';
import { ParentButton } from '../../../components/ui';
import { parentApi } from '../../../lib/parentApi';
import { useChildrenStore } from '../../../stores/childrenStore';
import type { ChildAvatar, ChildProfile, PetType } from '../../../types/models';
import { parentTheme } from '../../../theme/tokens';

const AVATARS: ChildAvatar[] = ['fox', 'bear', 'owl', 'panda', 'unicorn', 'robot'];
const PETS: PetType[] = ['bunny', 'puppy', 'kitten', 'dragon'];

type FormState = {
  name: string;
  age: number;
  avatar: ChildAvatar;
  petType: PetType;
  petName: string;
};

const emptyForm = (): FormState => ({
  name: '',
  age: 6,
  avatar: 'fox',
  petType: 'bunny',
  petName: '',
});

export default function ParentChildrenScreen() {
  const { t } = useTranslation();
  const children = useChildrenStore((state) => state.children);
  const loading = useChildrenStore((state) => state.loading);
  const refresh = useChildrenStore((state) => state.refresh);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ChildProfile | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!editing) {
      return;
    }
    setForm({
      name: editing.name,
      age: editing.age,
      avatar: editing.avatar,
      petType: editing.pet?.type ?? 'bunny',
      petName: editing.pet?.name ?? '',
    });
    setShowForm(true);
  }, [editing]);

  function resetForm() {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(false);
    setError(null);
  }

  async function onSave() {
    if (form.name.trim().length < 2 || form.age < 4 || form.age > 12) {
      setError(t('parent.childValidation'));
      return;
    }
    if (!editing && form.petName.trim().length < 2) {
      setError(t('parent.childValidation'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await parentApi.updateChild({
          childId: editing.id,
          name: form.name,
          age: form.age,
          avatar: form.avatar,
        });
      } else {
        await parentApi.createChild({
          name: form.name,
          age: form.age,
          avatar: form.avatar,
          petType: form.petType,
          petName: form.petName,
        });
      }
      await refresh();
      resetForm();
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
          title={t('parent.childrenTitle')}
          subtitle={t('parent.childrenBody')}
        />

        {loading && children.length === 0 ? (
          <ActivityIndicator color={parentTheme.colors.primary} />
        ) : (
          children.map((child) => (
            <View key={child.id} style={parentFormStyles.card}>
              <View style={styles.cardTop}>
                <UserCircle size={36} color={parentTheme.colors.primary} weight="fill" />
                <View style={styles.cardText}>
                  <Text style={parentFormStyles.cardTitle}>{child.name}</Text>
                  <Text style={parentFormStyles.cardMeta}>
                    {t('profile.age', { age: child.age })} · {t(`avatars.${child.avatar}`)}
                  </Text>
                  {child.pet ? (
                    <View style={styles.petRow}>
                      <PawPrint size={16} color={parentTheme.colors.textMuted} weight="fill" />
                      <Text style={parentFormStyles.cardMeta}>
                        {child.pet.name} ({t(`pets.${child.pet.type}`)})
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <View style={parentFormStyles.rowActions}>
                <ParentButton
                  label={t('parent.edit')}
                  variant="secondary"
                  style={styles.flexBtn}
                  onPress={() => setEditing(child)}
                />
                <ParentButton
                  label={t('parent.delete')}
                  variant="secondary"
                  style={styles.flexBtn}
                  disabled={children.length <= 1}
                  onPress={() => {
                    void (async () => {
                      await parentApi.deleteChild(child.id);
                      await refresh();
                    })();
                  }}
                />
              </View>
            </View>
          ))
        )}

        {!showForm ? (
          <ParentButton
            label={t('parent.addChild')}
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
          />
        ) : (
          <View style={parentFormStyles.section}>
            <Text style={styles.sectionTitle}>
              {editing ? t('parent.editChildTitle') : t('parent.newChildTitle')}
            </Text>
            <FieldLabel label={t('onboarding.childName')} />
            <TextInput
              style={parentFormStyles.input}
              value={form.name}
              onChangeText={(name) => setForm((prev) => ({ ...prev, name }))}
            />
            <FieldLabel label={t('onboarding.childAge')} />
            <TextInput
              keyboardType="number-pad"
              style={parentFormStyles.input}
              value={String(form.age)}
              onChangeText={(value) => {
                const age = Number(value.replace(/[^0-9]/g, '')) || 0;
                setForm((prev) => ({ ...prev, age }));
              }}
            />
            <FieldLabel label={t('onboarding.childAvatar')} />
            <View style={styles.grid}>
              {AVATARS.map((avatar) => {
                const active = form.avatar === avatar;
                return (
                  <Pressable
                    key={avatar}
                    onPress={() => setForm((prev) => ({ ...prev, avatar }))}
                    style={[styles.chip, active ? styles.chipActive : null]}
                  >
                    <Text style={[styles.chipLabel, active ? styles.chipLabelActive : null]}>
                      {t(`avatars.${avatar}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!editing ? (
              <>
                <FieldLabel label={t('onboarding.petTitle')} />
                <View style={styles.grid}>
                  {PETS.map((petType) => {
                    const active = form.petType === petType;
                    return (
                      <Pressable
                        key={petType}
                        onPress={() => setForm((prev) => ({ ...prev, petType }))}
                        style={[styles.chip, active ? styles.chipActive : null]}
                      >
                        <Text style={[styles.chipLabel, active ? styles.chipLabelActive : null]}>
                          {t(`pets.${petType}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <FieldLabel label={t('onboarding.petName')} />
                <TextInput
                  style={parentFormStyles.input}
                  value={form.petName}
                  onChangeText={(petName) => setForm((prev) => ({ ...prev, petName }))}
                />
              </>
            ) : null}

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
  cardTop: {
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
    alignItems: 'center',
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  petRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: parentTheme.spacing.sm,
    marginBottom: parentTheme.spacing.sm,
  },
  chip: {
    minHeight: 40,
    borderRadius: parentTheme.radii.sm,
    borderWidth: 1,
    borderColor: parentTheme.colors.border,
    backgroundColor: parentTheme.colors.surface,
    paddingHorizontal: parentTheme.spacing.md,
    justifyContent: 'center',
  },
  chipActive: {
    borderColor: parentTheme.colors.primary,
    backgroundColor: parentTheme.colors.primaryLight,
  },
  chipLabel: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
  },
  chipLabelActive: {
    color: parentTheme.colors.primary,
    fontFamily: parentTheme.fonts.title,
  },
});
