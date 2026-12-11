import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import { render, type RenderOptions } from '@testing-library/react-native';

import en from '../../locales/en.json';
import he from '../../locales/he.json';

let ready = false;

export async function ensureTestI18n(language: 'he' | 'en' = 'he'): Promise<typeof i18n> {
  if (!ready) {
    await i18n.use(initReactI18next).init({
      lng: language,
      fallbackLng: 'en',
      resources: {
        he: { translation: he },
        en: { translation: en },
      },
      interpolation: { escapeValue: false },
    });
    ready = true;
  } else if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }
  return i18n;
}

function Wrapper({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

export async function renderWithI18n(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) {
  return render(ui, { wrapper: Wrapper, ...options });
}
