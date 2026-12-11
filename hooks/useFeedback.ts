import { useCallback, useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

const SOUNDS = {
  ding: require('../assets/sounds/ding.wav'),
  pop: require('../assets/sounds/pop.wav'),
  cheer: require('../assets/sounds/cheer.wav'),
  heart: require('../assets/sounds/heart.wav'),
} as const;

export type FeedbackSound = keyof typeof SOUNDS;

type HapticStrength = 'light' | 'medium' | 'heavy';

type FeedbackOptions = {
  haptic?: boolean | HapticStrength;
  sound?: boolean | FeedbackSound;
};

export function useFeedback() {
  const soundsRef = useRef<Partial<Record<FeedbackSound, Audio.Sound>>>({});

  useEffect(() => {
    let mounted = true;

    async function loadSounds() {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });
        const entries = await Promise.all(
          (Object.keys(SOUNDS) as FeedbackSound[]).map(async (key) => {
            const { sound } = await Audio.Sound.createAsync(SOUNDS[key], {
              shouldPlay: false,
              volume: 0.8,
            });
            return [key, sound] as const;
          }),
        );
        if (!mounted) {
          await Promise.all(entries.map(([, sound]) => sound.unloadAsync()));
          return;
        }
        soundsRef.current = Object.fromEntries(entries);
      } catch {
        // Sounds optional on web / unsupported runtimes.
      }
    }

    void loadSounds();

    return () => {
      mounted = false;
      const loaded = soundsRef.current;
      soundsRef.current = {};
      Object.values(loaded).forEach((sound) => {
        if (sound) {
          void sound.unloadAsync();
        }
      });
    };
  }, []);

  const playFeedback = useCallback(async (options: FeedbackOptions = {}) => {
    const { haptic = true, sound = true } = options;

    if (haptic) {
      const strength: HapticStrength =
        haptic === true ? 'medium' : haptic;
      try {
        if (strength === 'light') {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else if (strength === 'heavy') {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      } catch {
        // Haptics unavailable on web / simulators.
      }
    }

    if (sound) {
      const key: FeedbackSound = sound === true ? 'ding' : sound;
      const clip = soundsRef.current[key] ?? soundsRef.current.ding;
      if (clip) {
        try {
          await clip.replayAsync();
        } catch {
          // Ignore playback failures.
        }
      }
    }
  }, []);

  return { playFeedback };
}
