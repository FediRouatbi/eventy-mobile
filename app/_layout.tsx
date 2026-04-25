import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AppProviders } from "@/components/layout/AppProviders";
import { useAppTheme } from "@/lib/theme/provider";

function RootNavigator() {
  const { colors, isDark } = useAppTheme();

  return (
    <>
      <StatusBar
        style={isDark ? "light" : "dark"}
        backgroundColor={colors.background}
        translucent={false}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          headerStyle: {
            backgroundColor: colors.card
          },
          headerTintColor: colors.foreground,
          headerTitleStyle: {
            fontWeight: "700"
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background
          }
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
