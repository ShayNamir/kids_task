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
    expect(child?.pet?.happiness).toBe(100);
    expect(child?.pet?.hunger).toBe(100);

    requests = await mockBackend.listPendingRequests();
    expect(requests.some((row) => row.id === completionId)).toBe(false);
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
