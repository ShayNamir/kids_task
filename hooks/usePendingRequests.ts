import { useCallback, useEffect, useState } from 'react';

import { parentApi } from '../lib/parentApi';
import type { PendingRequest } from '../types/parent';
import { useChildrenStore } from '../stores/childrenStore';

export function usePendingRequests() {
  const [items, setItems] = useState<PendingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const refreshChildren = useChildrenStore((state) => state.refresh);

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
      setBusyId(completionId);
      try {
        await parentApi.approveCompletion(completionId);
        await Promise.all([refresh(), refreshChildren()]);
      } finally {
        setBusyId(null);
      }
    },
    [refresh, refreshChildren],
  );

  const returnCompletion = useCallback(
    async (completionId: string) => {
      setBusyId(completionId);
      try {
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
      setBusyId(redemptionId);
      try {
        await parentApi.resolveRedemption(redemptionId, fulfil);
        await Promise.all([refresh(), refreshChildren()]);
      } finally {
        setBusyId(null);
      }
    },
    [refresh, refreshChildren],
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
