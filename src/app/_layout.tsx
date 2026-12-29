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

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { ToastProvider } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { AppProvider, useApp } from "@/store/AppProvider";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { state, currentUser, business, syncError, refresh, refreshing } = useApp();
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

  if (state.session.userId && !business && syncError) {
    return (
      <View style={styles.errorScreen}>
        <View style={styles.errorCard}>
          <AppText variant="h2" align="center">
            Gagal memuat data
          </AppText>
          <AppText variant="body" color={colors.muted} align="center">
            {syncError}
          </AppText>
          <Button
            label="Coba Lagi"
            icon="refresh-outline"
            loading={refreshing}
            onPress={() => void refresh()}
          />
        </View>
      </View>
    );
  }

  const loggedIn = Boolean(currentUser && business);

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
        <Stack.Protected guard={loggedIn}>
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="kendaraan/[id]" />
          <Stack.Screen name="kendaraan/tambah" />
          <Stack.Screen name="kendaraan/edit/[id]" />
          <Stack.Screen name="booking-baru" />
          <Stack.Screen name="booking-detail/[id]" />
          <Stack.Screen name="checkout/[id]" />
          <Stack.Screen name="checkin/[id]" />
          <Stack.Screen name="invoice/[id]" />
          <Stack.Screen name="pelanggan/[id]" />
          <Stack.Screen name="pelanggan/tambah" />
          <Stack.Screen name="pelanggan/edit/[id]" />
          <Stack.Screen name="tim/index" />
          <Stack.Screen name="tim/tambah" />
          <Stack.Screen name="laporan" />
          <Stack.Screen name="langganan" />
          <Stack.Screen name="pengaturan" />
          <Stack.Screen name="profil" />
          <Stack.Screen name="bantuan" />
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
  errorScreen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorCard: {
    width: "100%",
    maxWidth: 360,
    gap: 14,
    alignItems: "center",
  },
});
