import { useAuthStore } from '../../stores/authStore';
import { useChildrenStore } from '../../stores/childrenStore';
import { useFamilyStore } from '../../stores/familyStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { mockBackend } from '../../lib/mockBackend';

export async function resetAppState(): Promise<void> {
  await mockBackend.reset();
  useAuthStore.setState({
    user: null,
    booting: false,
    busy: false,
    error: null,
    parentUnlocked: false,
  });
  useFamilyStore.setState({
    family: null,
    parent: null,
    loading: false,
    error: null,
  });
  useChildrenStore.setState({
    children: [],
    activeChildId: null,
    loading: false,
    error: null,
  });
  useOnboardingStore.getState().reset();
}
