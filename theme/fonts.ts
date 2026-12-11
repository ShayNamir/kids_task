import { useFonts as useExpoFonts } from 'expo-font';
import {
  Heebo_400Regular,
  Heebo_700Bold,
} from '@expo-google-fonts/heebo';
import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_700Bold,
} from '@expo-google-fonts/rubik';
import { VarelaRound_400Regular } from '@expo-google-fonts/varela-round';

export const appFonts = {
  VarelaRound_400Regular,
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_700Bold,
  Heebo_400Regular,
  Heebo_700Bold,
};

export function useAppFonts(): boolean {
  const [loaded] = useExpoFonts(appFonts);
  return loaded;
}
