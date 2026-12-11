import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { parentTheme } from '../../theme/tokens';

type ParentProgressBarProps = {
  progress: number;
  style?: ViewStyle;
};

export function ParentProgressBar({ progress, style }: ParentProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const width = useSharedValue(clamped);

  useEffect(() => {
    width.value = withTiming(clamped, { duration: 400 });
  }, [clamped, width]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${width.value * 100}%`,
  }));

  return (
    <View style={[styles.track, style]}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: parentTheme.radii.sm,
    backgroundColor: parentTheme.colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: parentTheme.radii.sm,
    backgroundColor: parentTheme.colors.primary,
  },
});
