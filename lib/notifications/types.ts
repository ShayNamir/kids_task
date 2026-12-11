export type DeviceRole = 'parent' | 'kid';

export type LocalNotification = {
  title: string;
  body: string;
  data?: Record<string, string | number | boolean | null>;
};

export type NotificationListener = (notification: LocalNotification) => void;

export type NotificationsService = {
  requestPermissions: () => Promise<boolean>;
  getPermissionStatus: () => Promise<'granted' | 'denied' | 'undetermined'>;
  getExpoPushToken: () => Promise<string | null>;
  registerToken: (role: DeviceRole, childId?: string) => Promise<void>;
  unregisterCurrentToken: () => Promise<void>;
  showLocal: (notification: LocalNotification) => Promise<void>;
  subscribeLocal: (listener: NotificationListener) => () => void;
};
