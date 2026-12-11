import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  kidTheme,
  parentTheme,
  type AppTheme,
  type KidTheme,
  type ParentTheme,
} from './tokens';

export type ThemeMode = 'kid' | 'parent';

type ThemeContextValue = {
  mode: ThemeMode;
  theme: AppTheme;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

type ThemeProviderProps = {
  children: ReactNode;
  initialMode?: ThemeMode;
};

export function ThemeProvider({
  children,
  initialMode = 'kid',
}: ThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const value = useMemo<ThemeContextValue>(() => {
    const theme: AppTheme = mode === 'kid' ? kidTheme : parentTheme;
    return { mode, theme, setMode };
  }, [mode]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

export function useKidTheme(): KidTheme {
  const { theme } = useTheme();
  if (theme.mode !== 'kid') {
    throw new Error('useKidTheme requires kid mode');
  }
  return theme;
}

export function useParentTheme(): ParentTheme {
  const { theme } = useTheme();
  if (theme.mode !== 'parent') {
    throw new Error('useParentTheme requires parent mode');
  }
  return theme;
}
