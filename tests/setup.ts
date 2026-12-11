process.env.EXPO_PUBLIC_USE_MOCK = 'true';
process.env.EXPO_PUBLIC_SUPABASE_URL = '';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = '';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-crypto', () => {
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_algorithm: string, data: string) =>
      createHash('sha256').update(data).digest('hex'),
  };
});

jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Medium: 'medium' },
  impactAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-av', () => ({
  Audio: {
    setAudioModeAsync: jest.fn(async () => undefined),
    Sound: {
      createAsync: jest.fn(async () => ({
        sound: {
          replayAsync: jest.fn(async () => undefined),
          unloadAsync: jest.fn(async () => undefined),
        },
      })),
    },
  },
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test]' })),
  scheduleNotificationAsync: jest.fn(async () => 'notification-id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  removeNotificationSubscription: jest.fn(),
  AndroidImportance: { MAX: 5 },
  setNotificationChannelAsync: jest.fn(async () => null),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: { extra: {}, eas: { projectId: 'test-project' } },
    executionEnvironment: 'storeClient',
    isDevice: false,
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: {
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
      canGoBack: jest.fn(() => false),
    },
    Redirect: ({ href }: { href: string }) =>
      React.createElement('Text', null, `redirect:${href}`),
    useLocalSearchParams: jest.fn(() => ({})),
    useRouter: () => ({
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
    }),
    usePathname: () => '/',
    Link: ({ children }: { children: React.ReactNode }) => children,
    Stack: {
      Screen: () => null,
    },
    Tabs: {
      Screen: () => null,
    },
  };
});

jest.mock('react-native-worklets', () => ({}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Animated = {
    View,
    createAnimatedComponent: (Component: unknown) => Component,
    call: () => undefined,
  };
  return {
    __esModule: true,
    default: Animated,
    View,
    createAnimatedComponent: (Component: unknown) => Component,
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: (fn: () => unknown) => fn(),
    withTiming: (value: unknown) => value,
    withDelay: (_delay: number, value: unknown) => value,
    withSpring: (value: unknown) => value,
    Easing: {
      linear: (fn: unknown) => fn,
      ease: (fn: unknown) => fn,
      quad: jest.fn(),
      sin: jest.fn(),
      out: (fn: unknown) => fn,
      in: (fn: unknown) => fn,
      inOut: (fn: unknown) => fn,
    },
    withRepeat: (value: unknown) => value,
    withSequence: (...values: unknown[]) => values[0],
    FadeIn: {},
    FadeOut: {},
    Layout: {},
    runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
    runOnUI: (fn: (...args: unknown[]) => unknown) => fn,
  };
});

jest.mock('../hooks/useFeedback', () => ({
  useFeedback: () => ({
    playFeedback: jest.fn(async () => undefined),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
});
