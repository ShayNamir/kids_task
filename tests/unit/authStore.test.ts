import { useAuthStore } from '../../stores/authStore';
import { mockBackend } from '../../lib/mockBackend';
import { resetAppState } from '../helpers/resetStores';

describe('authStore', () => {
  beforeEach(async () => {
    await resetAppState();
  });

  it('signs up and stores the session user', async () => {
    await useAuthStore.getState().signUp('parent@example.com', 'secret12', 'Dana');
    const state = useAuthStore.getState();
    expect(state.user?.email).toBe('parent@example.com');
    expect(state.busy).toBe(false);
    expect(state.parentUnlocked).toBe(false);
    expect(state.error).toBeNull();
  });

  it('signs in with matching credentials', async () => {
    await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
    await useAuthStore.getState().signIn('parent@example.com', 'secret12');
    expect(useAuthStore.getState().user?.email).toBe('parent@example.com');
  });

  it('records an error and rethrows on bad sign-in', async () => {
    await expect(
      useAuthStore.getState().signIn('missing@example.com', 'nope'),
    ).rejects.toThrow();
    expect(useAuthStore.getState().error).toBeTruthy();
    expect(useAuthStore.getState().busy).toBe(false);
  });

  it('unlocks and locks the parent gate', () => {
    useAuthStore.getState().unlockParent();
    expect(useAuthStore.getState().parentUnlocked).toBe(true);
    useAuthStore.getState().lockParent();
    expect(useAuthStore.getState().parentUnlocked).toBe(false);
  });

  it('hydrates from mock session', async () => {
    await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
    await mockBackend.clearSignedOut();
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().user?.email).toBe('parent@example.com');
    expect(useAuthStore.getState().booting).toBe(false);
  });

  it('signs out and clears parent unlock', async () => {
    await useAuthStore.getState().signUp('parent@example.com', 'secret12', 'Dana');
    useAuthStore.getState().unlockParent();
    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().parentUnlocked).toBe(false);
  });
});
