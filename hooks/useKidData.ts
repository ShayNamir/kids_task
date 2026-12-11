import { useCallback, useEffect, useRef, useState } from 'react';

import { kidApi } from '../lib/kidApi';
import { isPetSleeping } from '../lib/petLogic';
import { useChildrenStore } from '../stores/childrenStore';
import { useFamilyStore } from '../stores/familyStore';
import type { KidReward, KidTodayTask } from '../types/kid';

export type ApprovalToastState = {
  visible: boolean;
  parentName: string;
  stars: number;
};

export function useKidData(childId: string) {
  const child = useChildrenStore((state) =>
    state.children.find((item) => item.id === childId),
  );
  const patchChild = useChildrenStore((state) => state.patchChild);
  const refreshChildren = useChildrenStore((state) => state.refresh);
  const family = useFamilyStore((state) => state.family);
  const parent = useFamilyStore((state) => state.parent);
  const [tasks, setTasks] = useState<KidTodayTask[]>([]);
  const [rewards, setRewards] = useState<KidReward[]>([]);
  const [requestedRewardIds, setRequestedRewardIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [celebration, setCelebration] = useState<'allDone' | 'levelUp' | null>(null);
  const [previousStage, setPreviousStage] = useState<number | null>(null);
  const [petFed, setPetFed] = useState(false);
  const [toast, setToast] = useState<ApprovalToastState>({
    visible: false,
    parentName: '',
    stars: 0,
  });
  const prevApprovedIds = useRef<Set<string>>(new Set());
  const prevCoins = useRef<number | null>(null);

  const reload = useCallback(async (withSpinner = true) => {
    if (!childId) {
      return;
    }
    if (withSpinner) {
      setLoading(true);
    }
    try {
      await refreshChildren();
      const familyId =
        family?.id ??
        useChildrenStore.getState().children.find((item) => item.id === childId)?.familyId;
      const [nextTasks, nextRewards, nextRequested] = await Promise.all([
        kidApi.getTodayTasks(childId),
        familyId ? kidApi.getRewards(familyId) : Promise.resolve([]),
        kidApi.getRequestedRewardIds(childId),
      ]);

      const newlyApproved = nextTasks.filter(
        (task) =>
          task.status === 'approved' &&
          task.completionId != null &&
          !prevApprovedIds.current.has(task.completionId),
      );
      if (newlyApproved.length > 0 && prevApprovedIds.current.size > 0) {
        const stars = newlyApproved.reduce((sum, task) => sum + task.coins, 0);
        setToast({
          visible: true,
          parentName: parent?.displayName || 'Parent',
          stars,
        });
        setPetFed(true);
        setTimeout(() => setPetFed(false), 1200);
      }
      prevApprovedIds.current = new Set(
        nextTasks
          .filter((task) => task.status === 'approved' && task.completionId)
          .map((task) => task.completionId as string),
      );

      setTasks(nextTasks);
      setRewards(nextRewards);
      setRequestedRewardIds(nextRequested);
    } finally {
      if (withSpinner) {
        setLoading(false);
      }
    }
  }, [childId, family?.id, parent?.displayName, refreshChildren]);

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
        const previous = prevCoins.current;
        patchChild(id, { coins });
        if (previous != null && coins > previous) {
          setToast({
            visible: true,
            parentName: parent?.displayName || 'Parent',
            stars: coins - previous,
          });
          setPetFed(true);
          setTimeout(() => setPetFed(false), 1200);
        }
        prevCoins.current = coins;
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
            lastActive: pet.lastActive,
            activeDays: current.pet.activeDays,
          },
        });
        setPetFed(true);
        setTimeout(() => setPetFed(false), 1200);
      },
    });
  }, [childId, parent?.displayName, patchChild, reload]);

  useEffect(() => {
    if (child?.pet && previousStage == null) {
      setPreviousStage(child.pet.stage);
    }
    if (child && prevCoins.current == null) {
      prevCoins.current = child.coins;
    }
  }, [child, previousStage]);

  const waitingCount = tasks.filter((task) => task.status === 'todo').length;
  const doneCount = tasks.filter((task) => task.status === 'approved').length;
  const allSubmitted =
    tasks.length > 0 && tasks.every((task) => task.status !== 'todo');
  const sleeping = isPetSleeping(child?.pet?.happiness ?? 100);

  return {
    child,
    tasks,
    rewards,
    requestedRewardIds,
    loading,
    waitingCount,
    doneCount,
    allSubmitted,
    sleeping,
    petFed,
    celebration,
    setCelebration,
    toast,
    hideToast: () => setToast((current) => ({ ...current, visible: false })),
    reload,
    setTasks,
    setRequestedRewardIds,
  };
}
