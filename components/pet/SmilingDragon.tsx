import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { kidTheme } from '../../theme/tokens';

type SmilingDragonProps = {
  sleeping?: boolean;
  size?: number;
  onJump?: () => void;
};

export function SmilingDragon({
  sleeping = false,
  size = 180,
  onJump,
}: SmilingDragonProps) {
  const breath = useSharedValue(1);
  const blink = useSharedValue(1);
  const jump = useSharedValue(0);

  useEffect(() => {
    breath.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [breath]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (sleeping) {
        return;
      }
      blink.value = withSequence(
        withTiming(0.12, { duration: 80 }),
        withTiming(1, { duration: 120 }),
      );
    }, 2800 + Math.random() * 2200);
    return () => clearInterval(interval);
  }, [blink, sleeping]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: sleeping ? 1 : breath.value },
      { translateY: jump.value },
    ],
  }));

  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: sleeping ? 0.15 : blink.value }],
  }));

  function handlePress() {
    jump.value = withSequence(
      withTiming(-18, { duration: 140 }),
      withTiming(0, { duration: 220, easing: Easing.bounce }),
    );
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onJump?.();
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      style={[styles.hit, { width: Math.max(64, size), height: Math.max(64, size) }]}
    >
      <Animated.View style={[styles.circle, { width: size, height: size }, bodyStyle]}>
        <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 120 120">
          <Circle cx="60" cy="62" r="42" fill={kidTheme.colors.pet} />
          <Path
            d="M28 48 C34 20, 52 18, 60 34 C68 18, 86 20, 92 48"
            fill={kidTheme.colors.successDark}
          />
          <Ellipse cx="30" cy="70" rx="10" ry="14" fill={kidTheme.colors.successDark} />
          <Ellipse cx="90" cy="70" rx="10" ry="14" fill={kidTheme.colors.successDark} />
          <Path
            d="M42 78 Q60 92 78 78"
            stroke={kidTheme.colors.successDark}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          {sleeping ? (
            <Path
              d="M86 34 L96 34 L86 44 L98 44"
              stroke={kidTheme.colors.coinText}
              strokeWidth="3"
              fill="none"
            />
          ) : null}
        </Svg>
        <Animated.View style={[styles.eyes, eyeStyle]}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    borderRadius: 999,
    backgroundColor: kidTheme.colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyes: {
    position: 'absolute',
    top: '42%',
    width: '32%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eye: {
    width: 12,
    height: 14,
    borderRadius: 8,
    backgroundColor: kidTheme.colors.successDark,
  },
});
