import { useCallback, useEffect, useState } from 'react';

import { notificationsService, type DeviceRole } from '../lib/notifications';
import { useAuthStore } from '../stores/authStore';

export function useNotificationsRegistration(role: DeviceRole, childId?: string | null) {
  const user = useAuthStore((state) => state.user);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>(
    'undetermined',
  );
  const [busy, setBusy] = useState(false);

  const refreshPermission = useCallback(async () => {
    setPermission(await notificationsService.getPermissionStatus());
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const granted = await notificationsService.requestPermissions();
      setPermission(granted ? 'granted' : 'denied');
      if (granted && user) {
        await notificationsService.registerToken(role, childId ?? undefined);
      }
      return granted;
    } finally {
      setBusy(false);
    }
  }, [childId, role, user]);

  useEffect(() => {
    void refreshPermission();
  }, [refreshPermission]);

  useEffect(() => {
    if (!user || permission !== 'granted') {
      return;
    }
    void notificationsService.registerToken(role, childId ?? undefined).catch(() => {
      // Token registration is best-effort (web / Expo Go projectId).
    });
  }, [user, permission, role, childId]);

  return { permission, busy, enable, refreshPermission };
}
