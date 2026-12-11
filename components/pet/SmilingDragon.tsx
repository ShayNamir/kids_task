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
import { Crown } from 'phosphor-react-native';

import { kidTheme } from '../../theme/tokens';

type SmilingDragonProps = {
  sleeping?: boolean;
  dancing?: boolean;
  showHeart?: boolean;
  showCrown?: boolean;
  stage?: number;
  size?: number;
  onJump?: () => void;
};

export function SmilingDragon({
  sleeping = false,
  dancing = false,
  showHeart = false,
  showCrown = false,
  stage = 1,
  size,
  onJump,
}: SmilingDragonProps) {
  const resolvedSize = size ?? (stage >= 3 ? 210 : stage === 2 ? 190 : 170);
  const breath = useSharedValue(1);
  const blink = useSharedValue(1);
  const jump = useSharedValue(0);
  const spin = useSharedValue(0);
  const heartY = useSharedValue(0);
  const heartOpacity = useSharedValue(0);

  useEffect(() => {
    if (dancing) {
      breath.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 220 }),
          withTiming(0.96, { duration: 220 }),
        ),
        -1,
        true,
      );
      spin.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 180 }),
          withTiming(8, { duration: 180 }),
        ),
        -1,
        true,
      );
      jump.value = withRepeat(
        withSequence(
          withTiming(-16, { duration: 220 }),
          withTiming(0, { duration: 220, easing: Easing.bounce }),
        ),
        -1,
        false,
      );
      return;
    }
    spin.value = withTiming(0, { duration: 200 });
    jump.value = withTiming(0, { duration: 200 });
    breath.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [breath, dancing, jump, spin]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (sleeping || dancing) {
        return;
      }
      blink.value = withSequence(
        withTiming(0.12, { duration: 80 }),
        withTiming(1, { duration: 120 }),
      );
    }, 2800 + Math.random() * 2200);
    return () => clearInterval(interval);
  }, [blink, dancing, sleeping]);

  useEffect(() => {
    if (!showHeart) {
      heartOpacity.value = 0;
      return;
    }
    heartY.value = 0;
    heartOpacity.value = 1;
    heartY.value = withTiming(-48, { duration: 900 });
    heartOpacity.value = withSequence(
      withTiming(1, { duration: 120 }),
      withTiming(0, { duration: 780 }),
    );
    jump.value = withSequence(
      withTiming(-22, { duration: 150 }),
      withTiming(0, { duration: 260, easing: Easing.bounce }),
    );
  }, [heartOpacity, heartY, jump, showHeart]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: sleeping ? 1 : breath.value },
      { translateY: jump.value },
      { rotate: `${spin.value}deg` },
    ],
  }));

  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: sleeping ? 0.15 : blink.value }],
  }));

  const heartStyle = useAnimatedStyle(() => ({
    opacity: heartOpacity.value,
    transform: [{ translateY: heartY.value }],
  }));

  function handlePress() {
    jump.value = withSequence(
      withTiming(-18, { duration: 140 }),
      withTiming(0, { duration: 220, easing: Easing.bounce }),
    );
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onJump?.();
  }

  const bodyScale = stage >= 3 ? 0.8 : stage === 2 ? 0.74 : 0.68;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      style={[
        styles.hit,
        { width: Math.max(64, resolvedSize), height: Math.max(64, resolvedSize) },
      ]}
    >
      {showCrown ? (
        <Crown size={36} color={kidTheme.colors.coin} weight="fill" style={styles.crown} />
      ) : null}
      <Animated.View
        style={[
          styles.circle,
          { width: resolvedSize, height: resolvedSize },
          bodyStyle,
        ]}
      >
        <Svg
          width={resolvedSize * bodyScale}
          height={resolvedSize * bodyScale}
          viewBox="0 0 120 120"
        >
          <Circle cx="60" cy="62" r={stage >= 3 ? 48 : stage === 2 ? 44 : 40} fill={kidTheme.colors.pet} />
          <Path
            d="M28 48 C34 20, 52 18, 60 34 C68 18, 86 20, 92 48"
            fill={kidTheme.colors.successDark}
          />
          {stage >= 2 ? (
            <Path
              d="M14 68 C8 48, 24 34, 38 50 C28 54, 22 62, 14 68"
              fill={kidTheme.colors.success}
            />
          ) : null}
          {stage >= 2 ? (
            <Path
              d="M106 68 C112 48, 96 34, 82 50 C92 54, 98 62, 106 68"
              fill={kidTheme.colors.success}
            />
          ) : null}
          <Ellipse cx="30" cy="70" rx="10" ry="14" fill={kidTheme.colors.successDark} />
          <Ellipse cx="90" cy="70" rx="10" ry="14" fill={kidTheme.colors.successDark} />
          {stage >= 2 ? (
            <Circle cx="48" cy="72" r="3" fill={kidTheme.colors.successLight} />
          ) : null}
          {stage >= 2 ? (
            <Circle cx="72" cy="72" r="3" fill={kidTheme.colors.successLight} />
          ) : null}
          {stage >= 3 ? (
            <Circle cx="60" cy="70" r="8" fill={kidTheme.colors.coin} />
          ) : null}
          {stage >= 3 ? (
            <Path
              d="M40 40 L46 28 L52 40"
              fill={kidTheme.colors.coin}
            />
          ) : null}
          {stage >= 3 ? (
            <Path
              d="M68 40 L74 28 L80 40"
              fill={kidTheme.colors.coin}
            />
          ) : null}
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
        <Animated.View style={[styles.heart, heartStyle]} pointerEvents="none">
          <Svg width={28} height={28} viewBox="0 0 24 24">
            <Path
              d="M12 21s-7-4.35-9.5-8.2C.3 9.7 2.1 6 5.6 6c1.9 0 3.2 1.1 4 2.2C10.4 7.1 11.7 6 13.6 6c3.5 0 5.3 3.7 3.1 6.8C19 16.65 12 21 12 21z"
              fill={kidTheme.colors.primary}
            />
          </Svg>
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
  heart: {
    position: 'absolute',
    top: '28%',
  },
  crown: {
    marginBottom: -8,
  },
});
