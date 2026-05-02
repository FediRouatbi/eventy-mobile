export type AppThemeColors = {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  input: string;
  ring: string;
  destructive: string;
  destructiveForeground: string;
};

export type AppTheme = {
  colors: AppThemeColors;
  typography: {
    hero: number;
    title: number;
    section: number;
    body: number;
    meta: number;
    small: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
};

const radiusBase = 14;
const typography = {
  hero: 30,
  title: 26,
  section: 21,
  body: 14,
  meta: 13,
  small: 12
};

export const lightTheme: AppTheme = {
  colors: {
    background: "#f9f6f2",
    foreground: "#4a413c",
    card: "#f9f6f2",
    cardForeground: "#312d2a",
    primary: "#bd6d43",
    primaryForeground: "#ffffff",
    secondary: "#ece4dc",
    secondaryForeground: "#655b54",
    muted: "#eee5dd",
    mutedForeground: "#90857f",
    accent: "#ece4dc",
    accentForeground: "#4a413c",
    border: "#ddd4cb",
    input: "#c2b8af",
    ring: "#bd6d43",
    destructive: "#db4b38",
    destructiveForeground: "#ffffff"
  },
  radius: {
    sm: radiusBase * 0.6,
    md: radiusBase * 0.8,
    lg: radiusBase,
    xl: radiusBase * 1.4
  },
  typography
};

export const darkTheme: AppTheme = {
  colors: {
    background: "#2f2e2d",
    foreground: "#d1cbc1",
    card: "#2f2e2d",
    cardForeground: "#f9f6f2",
    primary: "#cf8052",
    primaryForeground: "#ffffff",
    secondary: "#f9f6f2",
    secondaryForeground: "#393735",
    muted: "#292827",
    mutedForeground: "#bfb4a7",
    accent: "#282421",
    accentForeground: "#f6f1e9",
    border: "#5a5651",
    input: "#6d655e",
    ring: "#cf8052",
    destructive: "#db4b38",
    destructiveForeground: "#ffffff"
  },
  radius: {
    sm: radiusBase * 0.6,
    md: radiusBase * 0.8,
    lg: radiusBase,
    xl: radiusBase * 1.4
  },
  typography
};
