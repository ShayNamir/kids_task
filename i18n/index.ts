import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager, Platform } from 'react-native';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../locales/en.json';
import he from '../locales/he.json';

export type AppLanguage = 'he' | 'en';

const LANGUAGE_STORAGE_KEY = 'kids-task.language';

const resources = {
  he: { translation: he },
  en: { translation: en },
} as const;

function applyRtl(language: AppLanguage): void {
  const shouldForceRtl = language === 'he';
  I18nManager.allowRTL(shouldForceRtl);
  I18nManager.forceRTL(shouldForceRtl);

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.dir = shouldForceRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }
}

function isAppLanguage(value: string | null): value is AppLanguage {
  return value === 'he' || value === 'en';
}

export async function initI18n(): Promise<AppLanguage> {
  const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
  const language: AppLanguage = isAppLanguage(stored) ? stored : 'he';

  applyRtl(language);

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
    });
  } else if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }

  return language;
}

export async function changeAppLanguage(language: AppLanguage): Promise<void> {
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  await i18n.changeLanguage(language);
  applyRtl(language);
}

export default i18n;
