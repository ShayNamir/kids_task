import { useCallback, useEffect, useState } from 'react';

import { parentApi } from '../lib/parentApi';
import type { CreateRewardInput, FamilyReward, UpdateRewardInput } from '../types/parent';

export function useParentRewards() {
  const [rewards, setRewards] = useState<FamilyReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRewards(await parentApi.listRewards());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'rewards_load_failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createReward = useCallback(
    async (input: CreateRewardInput) => {
      await parentApi.createReward(input);
      await refresh();
    },
    [refresh],
  );

  const updateReward = useCallback(
    async (input: UpdateRewardInput) => {
      await parentApi.updateReward(input);
      await refresh();
    },
    [refresh],
  );

  const deleteReward = useCallback(
    async (rewardId: string) => {
      await parentApi.deleteReward(rewardId);
      await refresh();
    },
    [refresh],
  );

  return { rewards, loading, error, refresh, createReward, updateReward, deleteReward };
}
