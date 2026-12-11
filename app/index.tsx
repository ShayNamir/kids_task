import { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LockKey, UserCircle } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoinBadge } from '../components/ui';
import { useAuthStore } from '../stores/authStore';
import { useChildrenStore } from '../stores/childrenStore';
import { useFamilyStore } from '../stores/familyStore';
import { kidTheme } from '../theme/tokens';

export default function ProfileSelectScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const booting = useAuthStore((state) => state.booting);
  const lockParent = useAuthStore((state) => state.lockParent);
  const parent = useFamilyStore((state) => state.parent);
  const refreshFamily = useFamilyStore((state) => state.refresh);
  const children = useChildrenStore((state) => state.children);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const setActiveChild = useChildrenStore((state) => state.setActiveChild);
  const familyLoading = useFamilyStore((state) => state.loading);
  const childrenLoading = useChildrenStore((state) => state.loading);
  const loading = familyLoading || childrenLoading;

  useEffect(() => {
    if (!user) {
      return;
    }
    void Promise.all([refreshFamily(), refreshChildren()]);
  }, [user, refreshFamily, refreshChildren]);

  if (booting || (user && loading && !parent)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={kidTheme.colors.primary} size="large" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (!parent?.familyId || children.length === 0 || !parent.onboardingComplete) {
    return <Redirect href="/onboarding/account" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('profile.title')}</Text>
        <Text style={styles.subtitle}>{t('profile.subtitle')}</Text>

        <View style={styles.list}>
          {children.map((child) => (
            <Pressable
              key={child.id}
              accessibilityRole="button"
              onPress={() => {
                setActiveChild(child.id);
                router.push(`/(kid)/${child.id}/home`);
              }}
              style={styles.childCard}
            >
              <View style={styles.avatarBubble}>
                <UserCircle size={40} color={kidTheme.colors.primary} weight="fill" />
              </View>
              <View style={styles.childText}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.childMeta}>
                  {t('profile.age', { age: child.age })}
                  {child.pet ? ` · ${child.pet.name}` : ''}
                </Text>
              </View>
              <CoinBadge value={child.coins} />
            </Pressable>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            lockParent();
            router.push('/(parent)/pin');
          }}
          style={styles.parentButton}
        >
          <LockKey size={28} color={kidTheme.colors.primaryText} weight="bold" />
          <Text style={styles.parentLabel}>{t('profile.parentEntry')}</Text>
        </Pressable>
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
    gap: kidTheme.spacing.lg,
    paddingBottom: 48,
  },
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
  list: { gap: kidTheme.spacing.md },
  childCard: {
    minHeight: 88,
    borderRadius: kidTheme.radii.lg,
    borderWidth: 2,
    borderColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    padding: kidTheme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.md,
  },
  avatarBubble: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: kidTheme.colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childText: { flex: 1 },
  childName: {
    fontFamily: kidTheme.fonts.title,
    fontSize: kidTheme.fontSizes.subtitle,
    color: kidTheme.colors.text,
    textAlign: 'start',
  },
  childMeta: {
    marginTop: 4,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.small,
    color: kidTheme.colors.textMuted,
    textAlign: 'start',
  },
  parentButton: {
    minHeight: 64,
    borderRadius: kidTheme.radii.lg,
    backgroundColor: kidTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: kidTheme.spacing.sm,
    paddingHorizontal: kidTheme.spacing.xl,
  },
  parentLabel: {
    color: kidTheme.colors.primaryText,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.subtitle,
  },
});
