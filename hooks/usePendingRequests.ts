import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { notificationsService } from '../lib/notifications';
import { parentApi } from '../lib/parentApi';
import { useChildrenStore } from '../stores/childrenStore';
import { useFamilyStore } from '../stores/familyStore';
import type { PendingRequest } from '../types/parent';

export function usePendingRequests() {
  const { t } = useTranslation();
  const [items, setItems] = useState<PendingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const parentName = useFamilyStore((state) => state.parent?.displayName ?? '');

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const next = await parentApi.listPendingRequests();
      setItems(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'pending_load_failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return parentApi.subscribePending(() => {
      void refresh();
    });
  }, [refresh]);

  const approveCompletion = useCallback(
    async (completionId: string) => {
      const item = items.find(
        (entry) => entry.kind === 'completion' && entry.id === completionId,
      );
      setBusyId(completionId);
      try {
        await parentApi.approveCompletion(completionId);
        if (item && item.kind === 'completion') {
          await notificationsService.showLocal({
            title: t('notifications.kidApprovedTitle'),
            body: t('notifications.kidApproved', {
              parent: parentName || t('notifications.parentFallback'),
              stars: item.coins,
            }),
            data: { kind: 'completion_approved', childId: item.childId },
          });
        }
        await Promise.all([refresh(), refreshChildren()]);
      } finally {
        setBusyId(null);
      }
    },
    [items, parentName, refresh, refreshChildren, t],
  );

  const returnCompletion = useCallback(
    async (completionId: string) => {
      setBusyId(completionId);
      try {
        // No kid push on return — iron rule: never punish.
        await parentApi.returnCompletion(completionId);
        await refresh();
      } finally {
        setBusyId(null);
      }
    },
    [refresh],
  );

  const resolveRedemption = useCallback(
    async (redemptionId: string, fulfil: boolean) => {
      const item = items.find(
        (entry) => entry.kind === 'redemption' && entry.id === redemptionId,
      );
      setBusyId(redemptionId);
      try {
        await parentApi.resolveRedemption(redemptionId, fulfil);
        if (fulfil && item && item.kind === 'redemption') {
          await notificationsService.showLocal({
            title: t('notifications.kidRewardTitle'),
            body: t('notifications.kidRewardReady', {
              parent: parentName || t('notifications.parentFallback'),
              reward: item.rewardTitle,
            }),
            data: { kind: 'redemption_fulfilled', childId: item.childId },
          });
        }
        await Promise.all([refresh(), refreshChildren()]);
      } finally {
        setBusyId(null);
      }
    },
    [items, parentName, refresh, refreshChildren, t],
  );

  return {
    items,
    loading,
    error,
    busyId,
    refresh,
    approveCompletion,
    returnCompletion,
    resolveRedemption,
  };
}
