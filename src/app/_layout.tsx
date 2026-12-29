import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/plus-jakarta-sans";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ToastProvider } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { AppProvider, useApp } from "@/store/AppProvider";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { state, currentUser, business } = useApp();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const ready = (fontsLoaded || Boolean(fontError)) && state.hydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) {
    return <View style={styles.loading} />;
  }

  const loggedIn = Boolean(currentUser);
  const hasBusiness = Boolean(currentUser && business);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Protected guard={!loggedIn}>
          <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        </Stack.Protected>
        <Stack.Protected guard={loggedIn && !hasBusiness}>
          <Stack.Screen name="(setup)" />
        </Stack.Protected>
        <Stack.Protected guard={hasBusiness}>
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="kendaraan/[id]" />
          <Stack.Screen name="kendaraan/tambah" />
          <Stack.Screen name="kendaraan/edit/[id]" />
          <Stack.Screen name="booking-baru" />
          <Stack.Screen name="booking-detail/[id]" />
          <Stack.Screen name="checkout/[id]" />
          <Stack.Screen name="checkin/[id]" />
          <Stack.Screen name="invoice/[id]" />
          <Stack.Screen name="pelanggan/index" />
          <Stack.Screen name="pelanggan/[id]" />
          <Stack.Screen name="pelanggan/tambah" />
          <Stack.Screen name="pelanggan/edit/[id]" />
          <Stack.Screen name="tim/index" />
          <Stack.Screen name="tim/undang" />
          <Stack.Screen name="tim/[id]" />
          <Stack.Screen name="laporan" />
          <Stack.Screen name="langganan" />
          <Stack.Screen name="pengaturan" />
          <Stack.Screen name="profil" />
          <Stack.Screen name="bantuan" />
          <Stack.Screen name="peta/[id]" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <ToastProvider>
          <RootNavigator />
        </ToastProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
