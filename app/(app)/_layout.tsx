import { Redirect } from "expo-router";
import { useRouter } from "expo-router";
import { Drawer } from "expo-router/drawer";
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
  DrawerToggleButton
} from "@react-navigation/drawer";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuthSession } from "@/features/auth/session";
import { useAppTheme } from "@/lib/theme/provider";

function AppDrawerContent(props: DrawerContentComponentProps) {
  const { colors, radius, mode, setMode } = useAppTheme();
  const { session, signOut } = useAuthSession();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isAuthenticated = session.isAuthenticated;

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={[
        styles.drawerContainer,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 12
        }
      ]}
    >
      <View style={[styles.profileCard, { borderColor: colors.border, borderRadius: radius.lg }]}>
        <Text style={[styles.drawerKicker, { color: colors.mutedForeground }]}>Eventy</Text>
        <Text style={[styles.drawerName, { color: colors.foreground }]}>
          {isAuthenticated ? session.userName ?? "Eventy User" : "Guest"}
        </Text>
        <Text style={[styles.drawerEmail, { color: colors.mutedForeground }]}>
          {isAuthenticated ? session.userEmail ?? "Signed in user" : "Browse events freely"}
        </Text>
      </View>

      <View style={styles.listWrap}>
        <DrawerItemList {...props} />
      </View>

      <DrawerItem
        label={`Theme: ${mode}`}
        labelStyle={[styles.drawerActionLabel, { color: colors.foreground }]}
        onPress={() => {
          const nextMode = mode === "system" ? "light" : mode === "light" ? "dark" : "system";
          setMode(nextMode);
        }}
      />
      {isAuthenticated ? (
        <DrawerItem
          label="Sign out"
          labelStyle={[styles.drawerActionLabel, { color: colors.destructive }]}
          onPress={() => {
            void signOut();
            props.navigation.closeDrawer();
          }}
        />
      ) : (
        <>
          <DrawerItem
            label="Login"
            labelStyle={[styles.drawerActionLabel, { color: colors.foreground }]}
            onPress={() => {
              props.navigation.closeDrawer();
              router.push("/(auth)/login");
            }}
          />
          <DrawerItem
            label="Create account"
            labelStyle={[styles.drawerActionLabel, { color: colors.foreground }]}
            onPress={() => {
              props.navigation.closeDrawer();
              router.push("/(auth)/register");
            }}
          />
        </>
      )}
    </DrawerContentScrollView>
  );
}

export default function AppLayout() {
  const { session, isHydrating } = useAuthSession();
  const { colors } = useAppTheme();
  const isAuthenticated = session.isAuthenticated;

  if (isHydrating) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Drawer
      drawerContent={(props) => <AppDrawerContent {...props} />}
      screenOptions={{
        headerShown: true,
        headerLeft: () => <DrawerToggleButton tintColor={colors.foreground} />,
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" },
        sceneStyle: { backgroundColor: colors.background },
        drawerStyle: { backgroundColor: colors.background },
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.foreground
      }}
    >
      <Drawer.Screen
        name="index"
        options={{
          title: "Home",
          drawerLabel: "Home"
        }}
      />
      <Drawer.Screen
        name="events/index"
        options={{
          title: "Events",
          drawerLabel: "Events"
        }}
      />
      <Drawer.Screen
        name="events/[eventId]"
        options={{
          drawerItemStyle: { display: "none" },
          title: "Event Details"
        }}
      />
      {isAuthenticated ? (
        <Drawer.Screen
          name="change-password"
          options={{
            title: "Change Password",
            drawerLabel: "Change Password"
          }}
        />
      ) : null}
    </Drawer>
  );
}

const styles = StyleSheet.create({
  drawerContainer: {
    flexGrow: 1,
    paddingTop: 8
  },
  profileCard: {
    borderWidth: 1,
    marginHorizontal: 12,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 4
  },
  drawerKicker: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  drawerName: {
    fontSize: 18,
    fontWeight: "700"
  },
  drawerEmail: {
    fontSize: 13
  },
  listWrap: {
    marginTop: 4
  },
  drawerActionLabel: {
    fontWeight: "600"
  }
});
