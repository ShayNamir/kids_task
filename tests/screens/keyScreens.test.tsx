import { screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import ProfileSelectScreen from '../../app/index';
import OnboardingAccountScreen from '../../app/onboarding/account';
import OnboardingChildScreen from '../../app/onboarding/child';
import KidHomeScreen from '../../app/(kid)/[childId]/home';
import KidTasksScreen from '../../app/(kid)/[childId]/tasks';
import KidShopScreen from '../../app/(kid)/[childId]/shop';
import ParentDashboardScreen from '../../app/(parent)/dashboard';
import ParentNewTaskScreen from '../../app/(parent)/tasks/new';
import { mockBackend } from '../../lib/mockBackend';
import { useAuthStore } from '../../stores/authStore';
import { useChildrenStore } from '../../stores/childrenStore';
import { useFamilyStore } from '../../stores/familyStore';
import { hashPin } from '../../utils/pin';
import { ensureTestI18n, renderWithI18n } from '../helpers/i18n';
import { resetAppState } from '../helpers/resetStores';

async function seedReadyFamily() {
  const user = await mockBackend.signUp('parent@example.com', 'secret12', 'Dana');
  await mockBackend.clearSignedOut();
  const pinHash = await hashPin('2468', user.id);
  await mockBackend.createFamily('Namir', 'Dana', pinHash);
  const childId = await mockBackend.createChildWithPet({
    name: 'Yael',
    age: 7,
    avatar: 'fox',
    petType: 'dragon',
    petName: 'Draco',
  });
  await mockBackend.setSeedTasks(['make-bed', 'tidy-room', 'homework']);
  await mockBackend.createReward({
    title: 'גלידה',
    icon: 'IceCream',
    cost: 50,
  });
  useAuthStore.setState({ user, booting: false, busy: false, error: null });
  await useFamilyStore.getState().refresh();
  await useChildrenStore.getState().refresh();
  return { user, childId };
}

describe('key screens (mock mode)', () => {
  beforeEach(async () => {
    await resetAppState();
    await ensureTestI18n('he');
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
  });

  it('profile select lists children and parent entry', async () => {
    await seedReadyFamily();
    await renderWithI18n(<ProfileSelectScreen />);
    await waitFor(() => {
      expect(screen.getByText('Yael')).toBeTruthy();
    });
    expect(screen.getByText('הורה')).toBeTruthy();
  });

  it('onboarding account step shows PIN pad and account fields', async () => {
    await renderWithI18n(<OnboardingAccountScreen />);
    expect(screen.getByText('חשבון הורה ו-PIN')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
  });

  it('onboarding child step renders', async () => {
    await renderWithI18n(<OnboardingChildScreen />);
    await waitFor(() => {
      expect(screen.getByText('הוספת ילד')).toBeTruthy();
    });
  });

  it('kid home / tasks / shop render for a seeded child', async () => {
    const { childId } = await seedReadyFamily();
    (useLocalSearchParams as jest.Mock).mockReturnValue({ childId });

    await renderWithI18n(<KidHomeScreen />);
    await waitFor(() => {
      expect(screen.getByText('היי Yael!')).toBeTruthy();
    });

    await renderWithI18n(<KidTasksScreen />);
    await waitFor(() => {
      expect(screen.getByText('משימות היום')).toBeTruthy();
    });

    await renderWithI18n(<KidShopScreen />);
    await waitFor(() => {
      expect(screen.getByText('חנות פרסים')).toBeTruthy();
    });
  });

  it('parent dashboard shows pending approve/return actions', async () => {
    await seedReadyFamily();
    await renderWithI18n(<ParentDashboardScreen />);
    await waitFor(() => {
      expect(screen.getByText('שלום, Dana')).toBeTruthy();
    });
    await waitFor(() => {
      expect(screen.getAllByText('אישור').length).toBeGreaterThan(0);
      expect(screen.getAllByText('החזרה').length).toBeGreaterThan(0);
    });
  });

  it('new task form shows live KidCard preview', async () => {
    await seedReadyFamily();
    await renderWithI18n(<ParentNewTaskScreen />);
    await waitFor(() => {
      expect(screen.getByText('משימה חדשה')).toBeTruthy();
      expect(screen.getByText('מתבנית')).toBeTruthy();
    });
    expect(screen.getAllByText('צחצוח שיניים בבוקר').length).toBeGreaterThan(0);
  });
});
