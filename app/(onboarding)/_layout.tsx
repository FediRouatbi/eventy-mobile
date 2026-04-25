import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuthSession } from "@/features/auth/session";

export default function OnboardingLayout() {
  const { session, isHydrating } = useAuthSession();

  if (isHydrating) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (session.hasCompletedOnboarding) {
    return <Redirect href="/(app)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false
      }}
    />
  );
}
