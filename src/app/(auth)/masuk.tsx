import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TopBarBrand } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { DEMO_PASSWORD } from "@/domain/constants";
import { useApp } from "@/store/AppProvider";

export default function MasukScreen() {
  const { login, quickLogin } = useApp();
  const toast = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    if (!identifier.trim()) {
      setError("Masukkan email atau nomor HP Anda.");
      return;
    }
    if (!password) {
      setError("Masukkan kata sandi.");
      return;
    }
    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error ?? "Gagal masuk.");
      toast.show(result.error ?? "Gagal masuk.", "error");
    }
  };

  const demo = (role: "owner" | "employee") => {
    const result = quickLogin(role);
    if (!result.ok) {
      toast.show(result.error ?? "Akun demo tidak tersedia.", "error");
    }
  };

  return (
    <Screen contentStyle={{ gap: 18, paddingTop: 20 }}>
      <TopBarBrand />

      <View style={{ marginTop: 18, gap: 6 }}>
        <AppText variant="display">Masuk</AppText>
        <AppText variant="body" color={colors.muted}>
          Kelola armada, booking, dan pembayaran rental Anda dari satu aplikasi.
        </AppText>
      </View>

      <Card style={{ gap: 14 }}>
        <Input
          label="Email atau nomor HP"
          placeholder="nama@email.com atau 0812..."
          value={identifier}
          onChangeText={(text) => {
            setIdentifier(text);
            setError("");
          }}
          icon="person-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
        />
        <Input
          label="Kata sandi"
          placeholder="Masukkan kata sandi"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setError("");
          }}
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
          textContentType="password"
          error={error || undefined}
          onSubmitEditing={submit}
          returnKeyType="done"
        />
        <Pressable
          onPress={() => router.push("/lupa-password")}
          hitSlop={6}
          style={{ alignSelf: "flex-end" }}
          accessibilityRole="button"
        >
          <AppText variant="smallStrong" color={colors.primaryDark}>
            Lupa kata sandi?
          </AppText>
        </Pressable>
        <Button label="Masuk" size="lg" icon="log-in-outline" onPress={submit} />
        <View style={styles.linkRow}>
          <AppText variant="small" color={colors.muted}>
            Belum punya akun?{" "}
          </AppText>
          <Pressable onPress={() => router.push("/daftar")} hitSlop={6} accessibilityRole="button">
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Daftar akun baru
            </AppText>
          </Pressable>
        </View>
      </Card>

      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <AppText variant="caption" color={colors.subtle}>
          atau masuk cepat dengan akun demo
        </AppText>
        <View style={styles.line} />
      </View>

      <View style={{ gap: 10 }}>
        <Card onPress={() => demo("owner")} style={{ gap: 12 }}>
          <View style={styles.demoRow}>
            <Avatar name="Budi Santoso" />
            <View style={{ flex: 1 }}>
              <AppText variant="title">Budi Santoso</AppText>
              <AppText variant="caption" color={colors.muted}>
                Pemilik · Rental Budi
              </AppText>
              <AppText variant="tiny" color={colors.subtle} style={{ marginTop: 2 }}>
                budi@rentalbudi.id
              </AppText>
            </View>
            <View style={styles.demoArrow}>
              <AppText variant="smallStrong" color={colors.primaryDark}>
                Masuk
              </AppText>
            </View>
          </View>
        </Card>
        <Card onPress={() => demo("employee")} style={{ gap: 12 }}>
          <View style={styles.demoRow}>
            <Avatar name="Dedi Kurniawan" tone="neutral" />
            <View style={{ flex: 1 }}>
              <AppText variant="title">Dedi Kurniawan</AppText>
              <AppText variant="caption" color={colors.muted}>
                Karyawan · Rental Budi
              </AppText>
              <AppText variant="tiny" color={colors.subtle} style={{ marginTop: 2 }}>
                dedi@rentalbudi.id
              </AppText>
            </View>
            <View style={[styles.demoArrow, { backgroundColor: colors.surfaceWarm }]}>
              <AppText variant="smallStrong" color={colors.muted}>
                Masuk
              </AppText>
            </View>
          </View>
        </Card>
      </View>

      <InfoBanner
        tone="neutral"
        icon="key-outline"
        message={`Kata sandi semua akun demo: ${DEMO_PASSWORD}. Data tersimpan lokal di perangkat Anda.`}
      />

      <Button
        label="Karyawan? Gabung lewat undangan"
        variant="outline"
        icon="people-outline"
        onPress={() => router.push("/gabung")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  linkRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  demoArrow: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
});
