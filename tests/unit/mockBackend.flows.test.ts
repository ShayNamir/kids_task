import { mockBackend } from '../../lib/mockBackend';
import { hashPin } from '../../utils/pin';
import { resetAppState } from '../helpers/resetStores';

async function onboardFamily() {
  const user = await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
  const pinHash = await hashPin('1357', user.id);
  await mockBackend.createFamily('Namir', 'Dana', pinHash);
  const childId = await mockBackend.createChildWithPet({
    name: 'Yael',
    age: 7,
    avatar: 'fox',
    petType: 'dragon',
    petName: 'Draco',
  });
  await mockBackend.setSeedTasks(['make-bed', 'tidy-room', 'homework']);
  return { user, childId };
}

describe('mock backend chore / reward flows', () => {
  beforeEach(async () => {
    await resetAppState();
  });

  it('verifies PIN against hex(SHA-256(pin:userId))', async () => {
    const { user } = await onboardFamily();
    await expect(mockBackend.verifyPin(user.id, '1357')).resolves.toBe(true);
    await expect(mockBackend.verifyPin(user.id, '0000')).resolves.toBe(false);
  });

  it('complete -> pending -> approve adds coins and caps pet stats', async () => {
    const { childId } = await onboardFamily();
    const tasks = await mockBackend.listTasks();
    const assignment = tasks.find((task) => task.childId === childId);
    expect(assignment).toBeTruthy();

    // Clear the seeded pending completion so we control the flow.
    const pending = await mockBackend.listPendingRequests();
    for (const item of pending) {
      if (item.kind === 'completion') {
        await mockBackend.returnCompletion(item.id);
      }
    }

    await mockBackend.updateChild(childId, {
      coins: 0,
      pet: {
        id: 'pet_test',
        childId,
        type: 'dragon',
        name: 'Draco',
        stage: 1,
        happiness: 95,
        hunger: 98,
        activeDays: 0,
        lastActive: null,
      },
    });

    const completionId = await mockBackend.requestCompletion(assignment!.assignmentId);
    let requests = await mockBackend.listPendingRequests();
    expect(requests.some((row) => row.id === completionId && row.kind === 'completion')).toBe(
      true,
    );

    await mockBackend.approveCompletion(completionId);
    const children = await mockBackend.getChildren();
    const child = children.find((row) => row.id === childId);
    expect(child?.coins).toBe(assignment!.coins);
    // SQL approve_completion: +15 happiness / +20 hunger, capped at 100
    expect(child?.pet?.happiness).toBe(100);
    expect(child?.pet?.hunger).toBe(100);
    expect(child?.pet?.activeDays).toBe(1);
    expect(child?.pet?.lastActive).toBe(new Date().toISOString().slice(0, 10));
    expect(child?.pet?.stage).toBe(1);

    requests = await mockBackend.listPendingRequests();
    expect(requests.some((row) => row.id === completionId)).toBe(false);
  });

  it('approveCompletion advances activeDays once per day and stages up at 7/14', async () => {
    const { childId } = await onboardFamily();
    const tasks = await mockBackend.listTasks();
    const assignment = tasks.find((task) => task.childId === childId)!;

    for (const item of await mockBackend.listPendingRequests()) {
      if (item.kind === 'completion') {
        await mockBackend.returnCompletion(item.id);
      }
    }

    await mockBackend.updateChild(childId, {
      pet: {
        id: 'pet_stage',
        childId,
        type: 'dragon',
        name: 'Draco',
        stage: 1,
        happiness: 50,
        hunger: 50,
        activeDays: 6,
        lastActive: '2026-12-01',
      },
    });

    const first = await mockBackend.requestCompletion(assignment.assignmentId);
    await mockBackend.approveCompletion(first);
    let pet = (await mockBackend.getChildren()).find((row) => row.id === childId)?.pet;
    expect(pet?.activeDays).toBe(7);
    expect(pet?.stage).toBe(2);
    expect(pet?.happiness).toBe(65);
    expect(pet?.hunger).toBe(70);

    // Same calendar day: activeDays must not double-count.
    const second = await mockBackend.requestCompletion(assignment.assignmentId);
    await mockBackend.approveCompletion(second);
    pet = (await mockBackend.getChildren()).find((row) => row.id === childId)?.pet;
    expect(pet?.activeDays).toBe(7);
    expect(pet?.stage).toBe(2);

    await mockBackend.updateChild(childId, {
      pet: {
        ...pet!,
        activeDays: 13,
        lastActive: '2026-12-01',
        stage: 2,
      },
    });
    const third = await mockBackend.requestCompletion(assignment.assignmentId);
    await mockBackend.approveCompletion(third);
    pet = (await mockBackend.getChildren()).find((row) => row.id === childId)?.pet;
    expect(pet?.activeDays).toBe(14);
    expect(pet?.stage).toBe(3);
  });

  it('return flow leaves coins and pet stats unchanged', async () => {
    const { childId } = await onboardFamily();
    await mockBackend.updateChild(childId, {
      coins: 12,
      pet: {
        id: 'pet_test',
        childId,
        type: 'dragon',
        name: 'Draco',
        stage: 1,
        happiness: 70,
        hunger: 60,
        activeDays: 3,
        lastActive: '2026-12-01',
      },
    });

    const pending = (await mockBackend.listPendingRequests()).find(
      (row) => row.kind === 'completion',
    );
    expect(pending).toBeTruthy();
    await mockBackend.returnCompletion(pending!.id);

    const child = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(child?.coins).toBe(12);
    expect(child?.pet?.happiness).toBe(70);
    expect(child?.pet?.hunger).toBe(60);
  });

  it('redemption deducts only on fulfil and refuses insufficient coins', async () => {
    const { childId } = await onboardFamily();
    const rewardId = await mockBackend.createReward({
      title: 'Ice cream',
      icon: 'IceCream',
      cost: 70,
    });

    await mockBackend.updateChild(childId, { coins: 100 });
    const redemptionId = await mockBackend.requestRedemption(rewardId, childId);
    let child = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(child?.coins).toBe(100);

    await mockBackend.resolveRedemption(redemptionId, true);
    child = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(child?.coins).toBe(30);

    const poorReward = await mockBackend.createReward({
      title: 'Big surprise',
      icon: 'Gift',
      cost: 300,
    });
    const poorRedemption = await mockBackend.requestRedemption(poorReward, childId);
    await expect(mockBackend.resolveRedemption(poorRedemption, true)).rejects.toThrow(
      /insufficient coins/i,
    );
    child = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(child?.coins).toBe(30);

    const declined = await mockBackend.requestRedemption(poorReward, childId);
    await mockBackend.updateChild(childId, { coins: 400 });
    await mockBackend.resolveRedemption(declined, false);
    child = (await mockBackend.getChildren()).find((row) => row.id === childId);
    expect(child?.coins).toBe(400);
  });
});
