import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf8'),
) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const FORBIDDEN = [
  'firebase-analytics',
  '@react-native-firebase/analytics',
  '@segment/analytics-react-native',
  'expo-ads-admob',
  'react-native-google-mobile-ads',
  'react-native-admob',
  'sentry-expo',
  '@sentry/react-native',
  'mixpanel-react-native',
  'amplitude-js',
  '@amplitude/analytics-react-native',
  'facebook-sdk',
  'react-native-fbsdk',
  'react-native-fbsdk-next',
  '@react-native-firebase/crashlytics',
  'expo-tracking-transparency',
];

describe('no third-party tracking/ads packages', () => {
  it('package.json dependencies exclude analytics/ads SDKs', () => {
    const all = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    };
    const findings = Object.keys(all).filter((name) =>
      FORBIDDEN.some(
        (banned) => name === banned || name.startsWith(`${banned}/`) || name.includes('admob'),
      ),
    );
    expect(findings).toEqual([]);
  });
});
