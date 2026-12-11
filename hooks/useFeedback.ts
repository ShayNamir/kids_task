import { useCallback, useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

const DING_SOUND = require('../assets/sounds/ding.wav');

type FeedbackOptions = {
  haptic?: boolean;
  sound?: boolean;
};

export function useFeedback() {
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadSound() {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });
        const { sound } = await Audio.Sound.createAsync(DING_SOUND, {
          shouldPlay: false,
          volume: 0.8,
        });
        if (mounted) {
          soundRef.current = sound;
        } else {
          await sound.unloadAsync();
        }
      } catch {
        // Sound is optional on platforms that cannot load assets.
      }
    }

    void loadSound();

    return () => {
      mounted = false;
      const sound = soundRef.current;
      soundRef.current = null;
      if (sound) {
        void sound.unloadAsync();
      }
    };
  }, []);

  const playFeedback = useCallback(async (options: FeedbackOptions = {}) => {
    const { haptic = true, sound = true } = options;

    if (haptic) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Haptics unavailable on web / simulators.
      }
    }

    if (sound && soundRef.current) {
      try {
        await soundRef.current.replayAsync();
      } catch {
        // Ignore playback failures.
      }
    }
  }, []);

  return { playFeedback };
}
