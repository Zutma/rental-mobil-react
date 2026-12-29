import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

export default function Index() {
  const { state, currentUser, business } = useApp();

  if (!state.hydrated) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!currentUser || !business) {
    return <Redirect href="/masuk" />;
  }
  return <Redirect href="/beranda" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
});
