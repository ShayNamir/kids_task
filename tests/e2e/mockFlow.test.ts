import { mockBackend } from '../../lib/mockBackend';
import { useAuthStore } from '../../stores/authStore';
import { useChildrenStore } from '../../stores/childrenStore';
import { useFamilyStore } from '../../stores/familyStore';
import { familyApi } from '../../lib/familyApi';
import { hashPin } from '../../utils/pin';
import { resetAppState } from '../helpers/resetStores';

/**
 * End-to-end mock-mode flow driven through stores + mockBackend:
 * parent signs up -> PIN -> child+pet -> 3 tasks -> kid done -> parent approve
 * -> coins/pet update -> reward request -> parent fulfil -> coins deducted.
 */
describe('mock-mode end-to-end flow', () => {
  beforeEach(async () => {
    await resetAppState();
  });

  it('runs the full parent/kid chore and reward loop', async () => {
    await useAuthStore.getState().signUp('family@example.com', 'secret12', 'Dana');
    const user = useAuthStore.getState().user;
    expect(user).toBeTruthy();

    await familyApi.createFamilyWithPin({
      familyName: 'Namir',
      displayName: 'Dana',
      pin: '9753',
      userId: user!.id,
    });
    expect(await mockBackend.verifyPin(user!.id, '9753')).toBe(true);
    useAuthStore.getState().unlockParent();
    expect(useAuthStore.getState().parentUnlocked).toBe(true);

    const childId = await familyApi.createChildWithPet({
      name: 'Yael',
      age: 8,
      avatar: 'fox',
      petType: 'dragon',
      petName: 'Draco',
    });
    await familyApi.completeOnboardingSeedTasks([
      'make-bed',
      'tidy-room',
      'brush-teeth-morning',
    ]);

    await useFamilyStore.getState().refresh();
    await useChildrenStore.getState().refresh();
    expect(useFamilyStore.getState().parent?.onboardingComplete).toBe(true);
    expect(useChildrenStore.getState().children).toHaveLength(1);

    // Clear seeded pending completion from materializeSeedTasks.
    for (const pending of await mockBackend.listPendingRequests()) {
      if (pending.kind === 'completion') {
        await mockBackend.returnCompletion(pending.id);
      }
    }

    const todayTasks = (await mockBackend.listTasks()).filter(
      (task) => task.childId === childId,
    );
    expect(todayTasks.length).toBeGreaterThanOrEqual(3);

    const first = todayTasks[0]!;
    const completionId = await mockBackend.requestCompletion(first.assignmentId);
    const pendingBefore = await mockBackend.listPendingRequests();
    expect(pendingBefore.some((row) => row.id === completionId)).toBe(true);

    await mockBackend.updateChild(childId, {
      coins: 0,
      pet: {
        id: 'pet_flow',
        childId,
        type: 'dragon',
        name: 'Draco',
        stage: 1,
        happiness: 80,
        hunger: 80,
        activeDays: 0,
        lastActive: null,
      },
    });

    await mockBackend.approveCompletion(completionId);
    await useChildrenStore.getState().refresh();
    const afterApprove = useChildrenStore.getState().children[0];
    expect(afterApprove?.coins).toBe(first.coins);
    // approve_completion: +15 happiness, +20 hunger (cap 100); first active day → stage 1
    expect(afterApprove?.pet?.happiness).toBe(95);
    expect(afterApprove?.pet?.hunger).toBe(100);
    expect(afterApprove?.pet?.activeDays).toBe(1);
    expect(afterApprove?.pet?.stage).toBe(1);

    const rewardId = await mockBackend.createReward({
      title: 'Ice cream',
      icon: 'IceCream',
      cost: first.coins,
    });
    // Give the kid enough coins if template cost exceeds one task payout.
    await mockBackend.updateChild(childId, {
      coins: Math.max(afterApprove?.coins ?? 0, first.coins),
    });
    const beforeRedeem = (await mockBackend.getChildren()).find((row) => row.id === childId)!;
    const redemptionId = await mockBackend.requestRedemption(rewardId, childId);
    expect(
      (await mockBackend.getChildren()).find((row) => row.id === childId)?.coins,
    ).toBe(beforeRedeem.coins);

    await mockBackend.resolveRedemption(redemptionId, true);
    const afterFulfil = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(afterFulfil?.coins).toBe(beforeRedeem.coins - first.coins);

    // Gate still works with the original PIN hash contract.
    const again = await hashPin('9753', user!.id);
    expect(await mockBackend.verifyPin(user!.id, '9753')).toBe(true);
    expect(again).toHaveLength(64);
  });
});
