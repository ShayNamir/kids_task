import { useFamilyStore } from '../../stores/familyStore';
import { mockBackend } from '../../lib/mockBackend';
import { hashPin } from '../../utils/pin';
import { resetAppState } from '../helpers/resetStores';

describe('familyStore', () => {
  beforeEach(async () => {
    await resetAppState();
  });

  it('refreshes parent and family from the mock backend', async () => {
    const user = await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
    const pinHash = await hashPin('1234', user.id);
    await mockBackend.createFamily('Namir', 'Dana', pinHash);

    await useFamilyStore.getState().refresh();

    const state = useFamilyStore.getState();
    expect(state.parent?.displayName).toBe('Dana');
    expect(state.family?.name).toBe('Namir');
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('marks onboarding complete on the in-memory parent', async () => {
    const user = await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
    const pinHash = await hashPin('1234', user.id);
    await mockBackend.createFamily('Namir', 'Dana', pinHash);
    await useFamilyStore.getState().refresh();

    useFamilyStore.getState().setOnboardingComplete();
    expect(useFamilyStore.getState().parent?.onboardingComplete).toBe(true);
  });
});
