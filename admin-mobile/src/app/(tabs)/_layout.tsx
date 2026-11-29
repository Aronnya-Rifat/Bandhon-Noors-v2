import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";

import {
  Redirect,
  Tabs,
  type Href,
} from "expo-router";
import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";

type IconName =
  React.ComponentProps<
    typeof MaterialCommunityIcons
  >["name"];

function TabIcon({
  name,
  color,
  size,
}: {
  name: IconName;
  color: React.ComponentProps<
    typeof MaterialCommunityIcons
  >["color"];
  size: number;
}) {
  return (
    <MaterialCommunityIcons
      name={name}
      color={color}
      size={size}
    />
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { token, user, isLoading } = useAuth();

  if (!isLoading && !token) {
    return (
      <Redirect href="/(auth)/login" />
    );
  }
  if (!isLoading && user?.must_change_password) {
    return <Redirect href={"/change-password" as Href} />;
  }
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor:
          colors.primary,
        tabBarInactiveTintColor:
          colors.tabInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginBottom: 5,
        },
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 7,
          paddingBottom: Math.max(
            insets.bottom,
            8,
          ),
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
          elevation: 14,
          shadowColor: colors.primaryDark,
          shadowOpacity: 0.12,
          shadowRadius: 10,
          shadowOffset: {
            width: 0,
            height: -4,
          },
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="products"
        options={{
          title: "Products",
          tabBarIcon: ({
            color,
            size,
          }) => (
            <TabIcon
              name="shopping-outline"
              color={
  typeof color === "string"
    ? color
    : colors.tabInactive
}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="categories"
        options={{
          title: "Categories",
          tabBarIcon: ({
            color,
            size,
          }) => (
            <TabIcon
              name="shape-outline"
              color={
  typeof color === "string"
    ? color
    : colors.tabInactive
}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({
            color,
          }) => (
            <MaterialCommunityIcons
              name="home"
              color="#FFFFFF"
              size={27}
              style={{
                width: 48,
                height: 48,
                textAlign: "center",
                textAlignVertical: "center",
                borderRadius: 24,
                overflow: "hidden",
                backgroundColor:
                  colors.primary,
                marginTop: -17,
              }}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="inventory"
        options={{
          title: "Inventory",
          tabBarIcon: ({
            color,
            size,
          }) => (
            <TabIcon
              name="clipboard-list-outline"
              color={
  typeof color === "string"
    ? color
    : colors.tabInactive
}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="stock"
        options={{
          title: "Stock",
          tabBarIcon: ({
            color,
            size,
          }) => (
            <TabIcon
              name="package-variant-closed"
              color={
  typeof color === "string"
    ? color
    : colors.tabInactive
}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
