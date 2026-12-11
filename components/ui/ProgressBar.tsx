import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { kidTheme } from '../../theme/tokens';

type ProgressBarProps = {
  progress: number;
  style?: ViewStyle;
};

export function ProgressBar({ progress, style }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const width = useSharedValue(clamped);

  useEffect(() => {
    width.value = withTiming(clamped, { duration: 450 });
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
    height: 18,
    borderRadius: kidTheme.radii.lg,
    backgroundColor: kidTheme.colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: kidTheme.radii.lg,
    backgroundColor: kidTheme.colors.success,
  },
});
