import {
  DeviceMobile,
  FilmSlate,
  ForkKnife,
  Gift,
  IceCream,
  MoonStars,
  Star,
  type Icon,
} from 'phosphor-react-native';

import { kidTheme } from '../../theme/tokens';

const ICONS: Record<string, Icon> = {
  DeviceMobile,
  ForkKnife,
  FilmSlate,
  MoonStars,
  IceCream,
  Gift,
  Star,
};

type RewardIconProps = {
  name: string;
  size?: number;
  color?: string;
};

export function RewardIcon({
  name,
  size = 32,
  color = kidTheme.colors.primary,
}: RewardIconProps) {
  const IconComponent = ICONS[name] ?? Gift;
  return <IconComponent size={size} color={color} weight="fill" />;
}
