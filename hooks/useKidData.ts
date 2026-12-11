import { useCallback, useEffect, useState } from 'react';

import { kidApi } from '../lib/kidApi';
import { useChildrenStore } from '../stores/childrenStore';
import { useFamilyStore } from '../stores/familyStore';
import type { KidReward, KidTodayTask } from '../types/kid';

export function useKidData(childId: string) {
  const child = useChildrenStore((state) =>
    state.children.find((item) => item.id === childId),
  );
  const patchChild = useChildrenStore((state) => state.patchChild);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const family = useFamilyStore((state) => state.family);
  const [tasks, setTasks] = useState<KidTodayTask[]>([]);
  const [rewards, setRewards] = useState<KidReward[]>([]);
  const [requestedRewardIds, setRequestedRewardIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [celebration, setCelebration] = useState<'allDone' | 'levelUp' | null>(null);
  const [previousStage, setPreviousStage] = useState<number | null>(null);

  const reload = useCallback(async (withSpinner = true) => {
    if (!childId) {
      return;
    }
    if (withSpinner) {
      setLoading(true);
    }
    try {
      const familyId =
        family?.id ??
        useChildrenStore.getState().children.find((item) => item.id === childId)?.familyId;
      const [nextTasks, nextRewards, nextRequested] = await Promise.all([
        kidApi.getTodayTasks(childId),
        familyId ? kidApi.getRewards(familyId) : Promise.resolve([]),
        kidApi.getRequestedRewardIds(childId),
      ]);
      setTasks(nextTasks);
      setRewards(nextRewards);
      setRequestedRewardIds(nextRequested);
      await refreshChildren();
    } finally {
      if (withSpinner) {
        setLoading(false);
      }
    }
  }, [childId, family?.id, refreshChildren]);

  useEffect(() => {
    void reload(true);
  }, [childId]); // eslint-disable-line react-hooks/exhaustive-deps -- intentional mount/id reload

  useEffect(() => {
    if (!childId) {
      return;
    }
    return kidApi.subscribeRealtime(childId, {
      onCompletionChange: () => {
        void reload(false);
      },
      onChildCoins: (id, coins) => {
        patchChild(id, { coins });
      },
      onPetUpdate: (id, pet) => {
        const current = useChildrenStore.getState().children.find((item) => item.id === id);
        if (!current?.pet) {
          return;
        }
        setPreviousStage((prev) => {
          if (prev != null && pet.stage > prev) {
            setCelebration('levelUp');
          }
          return pet.stage;
        });
        patchChild(id, {
          pet: {
            ...current.pet,
            happiness: pet.happiness,
            hunger: pet.hunger,
            stage: pet.stage,
          },
        });
      },
    });
  }, [childId, patchChild, reload]);

  useEffect(() => {
    if (child?.pet && previousStage == null) {
      setPreviousStage(child.pet.stage);
    }
  }, [child?.pet, previousStage]);

  const waitingCount = tasks.filter((task) => task.status === 'todo').length;
  const doneCount = tasks.filter((task) => task.status === 'approved').length;
  const allSubmitted =
    tasks.length > 0 && tasks.every((task) => task.status !== 'todo');

  return {
    child,
    tasks,
    rewards,
    requestedRewardIds,
    loading,
    waitingCount,
    doneCount,
    allSubmitted,
    celebration,
    setCelebration,
    reload,
    setTasks,
    setRequestedRewardIds,
  };
}
