import { useChildrenStore } from '../../stores/childrenStore';
import { mockBackend } from '../../lib/mockBackend';
import { hashPin } from '../../utils/pin';
import { resetAppState } from '../helpers/resetStores';

async function seedFamilyWithChild() {
  const user = await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
  const pinHash = await hashPin('1234', user.id);
  await mockBackend.createFamily('Namir', 'Dana', pinHash);
  const childId = await mockBackend.createChildWithPet({
    name: 'Yael',
    age: 7,
    avatar: 'fox',
    petType: 'dragon',
    petName: 'Draco',
  });
  return childId;
}

describe('childrenStore', () => {
  beforeEach(async () => {
    await resetAppState();
  });

  it('loads children from the mock backend', async () => {
    await seedFamilyWithChild();
    await useChildrenStore.getState().refresh();
    const state = useChildrenStore.getState();
    expect(state.children).toHaveLength(1);
    expect(state.children[0]?.name).toBe('Yael');
    expect(state.children[0]?.pet?.name).toBe('Draco');
  });

  it('sets the active child and patches local coins', async () => {
    const childId = await seedFamilyWithChild();
    await useChildrenStore.getState().refresh();
    useChildrenStore.getState().setActiveChild(childId);
    useChildrenStore.getState().patchChild(childId, { coins: 42 });

    const state = useChildrenStore.getState();
    expect(state.activeChildId).toBe(childId);
    expect(state.children[0]?.coins).toBe(42);
  });
});
