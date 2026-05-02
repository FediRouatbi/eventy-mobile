import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuthSession } from "@/features/auth/session";
import { useAppTheme } from "@/lib/theme/provider";

export default function AppLayout() {
  const { session, isHydrating } = useAuthSession();
  const { colors } = useAppTheme();

  if (isHydrating) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="events/[eventId]"
        options={{
          headerShown: true,
          title: "Event Details"
        }}
      />
      <Stack.Screen
        name="orders/[orderId]"
        options={{
          headerShown: true,
          title: "Order Receipt"
        }}
      />
      <Stack.Screen
        name="checkout/success"
        options={{
          headerShown: true,
          title: "Payment Complete"
        }}
      />
      <Stack.Screen
        name="checkout/cancel"
        options={{
          headerShown: true,
          title: "Checkout Cancelled"
        }}
      />
      <Stack.Screen
        name="change-password"
        options={{
          headerShown: true,
          title: "Change Password"
        }}
      />
    </Stack>
  );
}
