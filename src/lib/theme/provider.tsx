import { createContext, PropsWithChildren, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

import { darkTheme, lightTheme } from "./tokens";

type ThemeMode = "light" | "dark" | "system";

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
  colors: typeof lightTheme.colors;
  radius: typeof lightTheme.radius;
  typography: typeof lightTheme.typography;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>("system");

  const isDark = mode === "system" ? systemScheme === "dark" : mode === "dark";
  const activeTheme = isDark ? darkTheme : lightTheme;

  const value = useMemo<ThemeContextValue>(() => {
    return {
      mode,
      setMode,
      isDark,
      colors: activeTheme.colors,
      radius: activeTheme.radius,
      typography: activeTheme.typography
    };
  }, [activeTheme.colors, activeTheme.radius, activeTheme.typography, isDark, mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }

  return context;
}
