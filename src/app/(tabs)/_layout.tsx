import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, font } from "@/constants/theme";

const TAB_ICONS: Record<
  string,
  {
    active: React.ComponentProps<typeof Ionicons>["name"];
    inactive: React.ComponentProps<typeof Ionicons>["name"];
  }
> = {
  beranda: { active: "home", inactive: "home-outline" },
  booking: { active: "calendar", inactive: "calendar-outline" },
  mobil: { active: "car-sport", inactive: "car-sport-outline" },
  pelanggan: { active: "people", inactive: "people-outline" },
  lainnya: { active: "menu", inactive: "menu-outline" },
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 58 + bottom,
          paddingTop: 6,
          paddingBottom: bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 8,
          shadowColor: "#1F2328",
          shadowOpacity: 0.05,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarLabelStyle: {
          fontFamily: font.medium,
          fontSize: 11,
          lineHeight: 14,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name] ?? TAB_ICONS.beranda;
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size}
              color={typeof color === "string" ? color : colors.muted}
            />
          );
        },
      })}
    >
      <Tabs.Screen name="beranda" options={{ title: "Beranda" }} />
      <Tabs.Screen name="booking" options={{ title: "Booking" }} />
      <Tabs.Screen name="mobil" options={{ title: "Mobil" }} />
      <Tabs.Screen name="pelanggan" options={{ title: "Pelanggan" }} />
      <Tabs.Screen name="lainnya" options={{ title: "Lainnya" }} />
    </Tabs>
  );
}
