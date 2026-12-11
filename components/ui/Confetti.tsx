import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { kidTheme } from '../../theme/tokens';

const PIECE_COLORS = [
  kidTheme.colors.primary,
  kidTheme.colors.success,
  kidTheme.colors.coin,
  kidTheme.colors.pet,
  '#7DB7FF',
] as const;

type ConfettiProps = {
  active: boolean;
  style?: ViewStyle;
};

type PieceProps = {
  index: number;
  active: boolean;
};

function ConfettiPiece({ index, active }: PieceProps) {
  const progress = useSharedValue(0);
  const startX = (index % 10) * 36 - 20;
  const drift = ((index * 17) % 60) - 30;
  const color = PIECE_COLORS[index % PIECE_COLORS.length] ?? kidTheme.colors.primary;
  const size = 8 + (index % 4) * 2;
  const delay = (index % 8) * 40;

  useEffect(() => {
    if (active) {
      progress.value = 0;
      progress.value = withDelay(
        delay,
        withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }),
      );
    } else {
      progress.value = 0;
    }
  }, [active, delay, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const visible = progress.value > 0 && progress.value < 1;
    return {
      opacity: visible ? 1 - progress.value : 0,
      transform: [
        { translateX: startX + drift * progress.value },
        { translateY: progress.value * 220 },
        { rotate: `${progress.value * 360}deg` },
        { scale: 1 - progress.value * 0.3 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: size,
          height: size * 1.4,
          backgroundColor: color,
          borderRadius: size / 3,
        },
        animatedStyle,
      ]}
    />
  );
}

export function Confetti({ active, style }: ConfettiProps) {
  return (
    <View pointerEvents="none" style={[styles.container, style]}>
      {Array.from({ length: 24 }, (_, index) => (
        <ConfettiPiece key={index} index={index} active={active} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    top: 12,
  },
});
