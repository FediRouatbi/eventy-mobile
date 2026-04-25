import { PropsWithChildren } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthSessionProvider } from "@/features/auth/session";
import { AppQueryProvider } from "@/lib/query/provider";
import { AppThemeProvider } from "@/lib/theme/provider";

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppQueryProvider>
          <AuthSessionProvider>{children}</AuthSessionProvider>
        </AppQueryProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
