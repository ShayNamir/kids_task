import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { House, ListChecks, Storefront } from 'phosphor-react-native';

import { kidTheme } from '../../../theme/tokens';

export default function KidTabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: kidTheme.colors.primary,
        tabBarInactiveTintColor: kidTheme.colors.textMuted,
        tabBarStyle: {
          height: 72,
          paddingBottom: 10,
          paddingTop: 8,
          backgroundColor: kidTheme.colors.surface,
          borderTopColor: kidTheme.colors.border,
        },
        tabBarLabelStyle: {
          fontFamily: kidTheme.fonts.body,
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('kid.tabs.home'),
          tabBarIcon: ({ color }) => (
            <House
              size={28}
              color={typeof color === 'string' ? color : kidTheme.colors.textMuted}
              weight="fill"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: t('kid.tabs.tasks'),
          tabBarIcon: ({ color }) => (
            <ListChecks
              size={28}
              color={typeof color === 'string' ? color : kidTheme.colors.textMuted}
              weight="bold"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: t('kid.tabs.shop'),
          tabBarIcon: ({ color }) => (
            <Storefront
              size={28}
              color={typeof color === 'string' ? color : kidTheme.colors.textMuted}
              weight="fill"
            />
          ),
        }}
      />
    </Tabs>
  );
}
