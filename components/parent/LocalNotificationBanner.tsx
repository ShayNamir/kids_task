import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell } from 'phosphor-react-native';

import {
  notificationsService,
  type LocalNotification,
} from '../../lib/notifications';
import { parentTheme } from '../../theme/tokens';

export function LocalNotificationBanner() {
  const [current, setCurrent] = useState<LocalNotification | null>(null);

  useEffect(() => {
    return notificationsService.subscribeLocal((notification) => {
      setCurrent(notification);
    });
  }, []);

  useEffect(() => {
    if (!current) {
      return;
    }
    const timer = setTimeout(() => setCurrent(null), 4200);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => setCurrent(null)}
      style={styles.wrap}
    >
      <View style={styles.icon}>
        <Bell size={18} color={parentTheme.colors.primary} weight="fill" />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: parentTheme.spacing.lg,
    start: parentTheme.spacing.lg,
    end: parentTheme.spacing.lg,
    zIndex: 50,
    backgroundColor: parentTheme.colors.surface,
    borderColor: parentTheme.colors.primary,
    borderWidth: 1,
    borderRadius: parentTheme.radii.md,
    padding: parentTheme.spacing.md,
    flexDirection: 'row',
    gap: parentTheme.spacing.sm,
    alignItems: 'flex-start',
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: parentTheme.radii.sm,
    backgroundColor: parentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: parentTheme.fonts.title,
    fontSize: parentTheme.fontSizes.body,
    color: parentTheme.colors.text,
    textAlign: 'start',
  },
  body: {
    fontFamily: parentTheme.fonts.body,
    fontSize: parentTheme.fontSizes.small,
    color: parentTheme.colors.textMuted,
    textAlign: 'start',
  },
});
