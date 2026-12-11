import {
  Backpack,
  Bed,
  Book,
  BookOpen,
  BowlFood,
  Drop,
  ForkKnife,
  House,
  MoonStars,
  PencilSimple,
  Star,
  Tooth,
  Trash,
  TShirt,
  type Icon,
} from 'phosphor-react-native';

import { kidTheme } from '../../theme/tokens';

const ICONS: Record<string, Icon> = {
  Tooth,
  Bed,
  TShirt,
  BowlFood,
  MoonStars,
  Backpack,
  House,
  ForkKnife,
  Trash,
  Bubbles: Drop,
  Drop,
  BookOpen,
  Book,
  PencilSimple,
  Star,
};

type TaskIconProps = {
  name: string;
  size?: number;
  color?: string;
};

export function TaskIcon({
  name,
  size = 28,
  color = kidTheme.colors.primary,
}: TaskIconProps) {
  const IconComponent = ICONS[name] ?? Star;
  return <IconComponent size={size} color={color} weight="fill" />;
}
