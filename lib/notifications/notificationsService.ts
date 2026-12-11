import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

import { getSupabase, isMockBackend } from '../supabase';
import type {
  DeviceRole,
  LocalNotification,
  NotificationListener,
  NotificationsService,
} from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const listeners = new Set<NotificationListener>();
let cachedToken: string | null = null;

function emitLocal(notification: LocalNotification): void {
  listeners.forEach((listener) => listener(notification));
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function resolveExpoToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId ??
    undefined;
  try {
    const result = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    cachedToken = result.data;
    return cachedToken;
  } catch {
    return null;
  }
}

export const notificationsService: NotificationsService = {
  async getPermissionStatus() {
    if (Platform.OS === 'web') {
      return 'undetermined';
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return 'granted';
    }
    if (current.status === 'denied') {
      return 'denied';
    }
    return 'undetermined';
  },

  async requestPermissions() {
    if (Platform.OS === 'web') {
      return false;
    }
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    const asked = await Notifications.requestPermissionsAsync();
    return Boolean(asked.granted);
  },

  async getExpoPushToken() {
    const granted = await this.requestPermissions();
    if (!granted) {
      return null;
    }
    return resolveExpoToken();
  },

  async registerToken(role: DeviceRole, childId?: string) {
    if (isMockBackend) {
      // Mock: no remote token store; keep a synthetic token for tests.
      cachedToken = cachedToken ?? `mock-token-${role}`;
      return;
    }
    const token = await this.getExpoPushToken();
    if (!token) {
      return;
    }
    const { error } = await getSupabase().rpc('register_push_token', {
      p_token: token,
      p_device_role: role,
      p_child_id: role === 'kid' ? childId ?? null : null,
      p_platform: Platform.OS,
    });
    if (error) {
      throw error;
    }
  },

  async unregisterCurrentToken() {
    if (!cachedToken) {
      return;
    }
    if (isMockBackend) {
      cachedToken = null;
      return;
    }
    const { error } = await getSupabase().rpc('unregister_push_token', {
      p_token: cachedToken,
    });
    if (error) {
      throw error;
    }
    cachedToken = null;
  },

  async showLocal(notification: LocalNotification) {
    emitLocal(notification);
    if (Platform.OS === 'web') {
      return;
    }
    const status = await this.getPermissionStatus();
    if (status !== 'granted') {
      return;
    }
    await ensureAndroidChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: notification.title,
        body: notification.body,
        data: notification.data ?? {},
      },
      trigger: null,
    });
  },

  subscribeLocal(listener: NotificationListener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Test helper: clear in-memory listeners/token without touching native modules. */
export function __resetNotificationsForTests(): void {
  listeners.clear();
  cachedToken = null;
}
