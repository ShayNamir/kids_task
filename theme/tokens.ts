export type Spacing = 4 | 8 | 12 | 16 | 24 | 32;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const satisfies Record<string, Spacing>;

export type KidTheme = {
  mode: 'kid';
  colors: {
    background: string;
    surface: string;
    primary: string;
    primaryText: string;
    success: string;
    successLight: string;
    successDark: string;
    coin: string;
    coinText: string;
    text: string;
    textMuted: string;
    border: string;
    pet: string;
  };
  fonts: {
    title: string;
    body: string;
  };
  fontSizes: {
    title: number;
    subtitle: number;
    body: number;
    small: number;
  };
  radii: {
    sm: number;
    md: number;
    lg: number;
  };
  spacing: typeof spacing;
};

export type ParentTheme = {
  mode: 'parent';
  colors: {
    background: string;
    surface: string;
    primary: string;
    primaryLight: string;
    text: string;
    textMuted: string;
    border: string;
  };
  fonts: {
    title: string;
    body: string;
  };
  fontSizes: {
    title: number;
    body: number;
    small: number;
  };
  radii: {
    sm: number;
    md: number;
  };
  spacing: typeof spacing;
};

export type AppTheme = KidTheme | ParentTheme;

export const kidTheme: KidTheme = {
  mode: 'kid',
  colors: {
    background: '#FFF8EE',
    surface: '#FFFFFF',
    primary: '#D85A30',
    primaryText: '#FFFFFF',
    success: '#1D9E75',
    successLight: '#E1F5EE',
    successDark: '#085041',
    coin: '#FAC775',
    coinText: '#633806',
    text: '#412402',
    textMuted: '#854F0B',
    border: '#F5C4B3',
    pet: '#1D9E75',
  },
  fonts: {
    title: 'VarelaRound_400Regular',
    body: 'Rubik_400Regular',
  },
  fontSizes: {
    title: 28,
    subtitle: 20,
    body: 17,
    small: 14,
  },
  radii: {
    sm: 16,
    md: 20,
    lg: 24,
  },
  spacing,
};

export const parentTheme: ParentTheme = {
  mode: 'parent',
  colors: {
    background: '#FFFFFF',
    surface: '#F7F7F5',
    primary: '#534AB7',
    primaryLight: '#EEEDFE',
    text: '#2C2C2A',
    textMuted: '#5F5E5A',
    border: '#D3D1C7',
  },
  fonts: {
    title: 'Heebo_700Bold',
    body: 'Heebo_400Regular',
  },
  fontSizes: {
    title: 22,
    body: 15,
    small: 13,
  },
  radii: {
    sm: 8,
    md: 12,
  },
  spacing,
};
