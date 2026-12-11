import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Slot, useLocalSearchParams, usePathname, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { House, ListChecks, Storefront } from 'phosphor-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { kidTheme } from '../../../theme/tokens';

type TabKey = 'home' | 'tasks' | 'shop';

export default function KidTabsLayout() {
  const { t } = useTranslation();
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const id = typeof childId === 'string' ? childId : childId?.[0] ?? '';
  const pathname = usePathname();

  const active: TabKey = pathname.includes('/shop')
    ? 'shop'
    : pathname.includes('/tasks')
      ? 'tasks'
      : 'home';

  function go(tab: TabKey) {
    router.replace(`/(kid)/${id}/${tab}`);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <Slot />
      </View>
      <View style={styles.bar}>
        <TabButton
          label={t('kid.tabs.home')}
          active={active === 'home'}
          onPress={() => go('home')}
          icon={House}
        />
        <TabButton
          label={t('kid.tabs.tasks')}
          active={active === 'tasks'}
          onPress={() => go('tasks')}
          icon={ListChecks}
        />
        <TabButton
          label={t('kid.tabs.shop')}
          active={active === 'shop'}
          onPress={() => go('shop')}
          icon={Storefront}
        />
      </View>
    </SafeAreaView>
  );
}

type TabButtonProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  icon: typeof House;
};

function TabButton({ label, active, onPress, icon: Icon }: TabButtonProps) {
  const color = active ? kidTheme.colors.primary : kidTheme.colors.textMuted;
  const mirror = Icon === ListChecks && I18nManager.isRTL;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.tab}>
      <Icon
        size={28}
        color={color}
        weight={active ? 'fill' : 'bold'}
        style={mirror ? styles.mirrored : undefined}
      />
      <Text style={[styles.tabLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: kidTheme.colors.background,
  },
  body: { flex: 1 },
  bar: {
    minHeight: 72,
    borderTopWidth: 1,
    borderTopColor: kidTheme.colors.border,
    backgroundColor: kidTheme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 8,
  },
  tab: {
    minWidth: 64,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontFamily: kidTheme.fonts.body,
    fontSize: 12,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
});
