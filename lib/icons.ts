import type { Icon } from 'phosphor-react-native';
import {
  Backpack,
  Bed,
  Book,
  BookOpen,
  BowlFood,
  CirclesThree,
  DeviceMobile,
  FilmSlate,
  ForkKnife,
  Gift,
  HandSoap,
  House,
  IceCream,
  MoonStars,
  PencilSimple,
  Star,
  Tooth,
  Trash,
  TShirt,
} from 'phosphor-react-native';

const ICON_MAP: Record<string, Icon> = {
  Tooth,
  Bed,
  TShirt,
  BowlFood,
  MoonStars,
  Backpack,
  House,
  ForkKnife,
  Trash,
  Bubbles: CirclesThree,
  HandSoap,
  BookOpen,
  Book,
  PencilSimple,
  DeviceMobile,
  FilmSlate,
  IceCream,
  Gift,
  Star,
};

export const TASK_ICON_OPTIONS = [
  'Tooth',
  'Bed',
  'TShirt',
  'BowlFood',
  'MoonStars',
  'Backpack',
  'House',
  'ForkKnife',
  'Trash',
  'Bubbles',
  'BookOpen',
  'Book',
  'PencilSimple',
] as const;

export const REWARD_ICON_OPTIONS = [
  'DeviceMobile',
  'ForkKnife',
  'FilmSlate',
  'MoonStars',
  'IceCream',
  'Gift',
  'Star',
] as const;

export const STAR_OPTIONS = [5, 10, 15, 20] as const;

export type TaskIconName = (typeof TASK_ICON_OPTIONS)[number];
export type RewardIconName = (typeof REWARD_ICON_OPTIONS)[number];

export function resolveIcon(name: string | null | undefined): Icon {
  if (!name) {
    return Star;
  }
  return ICON_MAP[name] ?? Star;
}
