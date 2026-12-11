import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Star } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';

import { kidTheme } from '../../theme/tokens';

type ApprovalToastProps = {
  visible: boolean;
  parentName: string;
  stars: number;
  onHide: () => void;
};

export function ApprovalToast({
  visible,
  parentName,
  stars,
  onHide,
}: ApprovalToastProps) {
  const { t } = useTranslation();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-12);

  useEffect(() => {
    if (!visible) {
      opacity.value = withTiming(0, { duration: 180 });
      return;
    }
    opacity.value = withTiming(1, { duration: 200 });
    translateY.value = withTiming(0, { duration: 200 });
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 220 });
      onHide();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onHide, opacity, translateY, visible]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View style={[styles.wrap, style]} pointerEvents="none">
      <View style={styles.row}>
        <Star size={22} color={kidTheme.colors.coinText} weight="fill" />
        <Text style={styles.text}>
          {t('kid.toast.approved', { parent: parentName, count: stars })}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 16,
    start: 16,
    end: 16,
    zIndex: 20,
    borderRadius: kidTheme.radii.md,
    backgroundColor: kidTheme.colors.coin,
    paddingHorizontal: kidTheme.spacing.lg,
    paddingVertical: kidTheme.spacing.md,
    minHeight: 64,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kidTheme.spacing.sm,
  },
  text: {
    flex: 1,
    fontFamily: kidTheme.fonts.body,
    fontSize: kidTheme.fontSizes.body,
    color: kidTheme.colors.coinText,
    textAlign: 'start',
  },
});
