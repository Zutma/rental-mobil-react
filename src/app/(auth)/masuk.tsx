import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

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
  const { login, quickLogin, configError } = useApp();
  const toast = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"form" | "owner" | "employee" | null>(null);

  const submit = async () => {
    if (busy) return;
    setError("");
    if (!identifier.trim()) {
      setError("Masukkan email atau nomor HP Anda.");
      return;
    }
    if (!password) {
      setError("Masukkan kata sandi.");
      return;
    }
    setBusy("form");
    const result = await login(identifier, password);
    setBusy(null);
    if (!result.ok) {
      setError(result.error ?? "Gagal masuk.");
      toast.show(result.error ?? "Gagal masuk.", "error");
    }
  };

  const demo = async (role: "owner" | "employee") => {
    if (busy) return;
    setBusy(role);
    const result = await quickLogin(role);
    setBusy(null);
    if (!result.ok) {
      toast.show(result.error ?? "Akun demo tidak tersedia.", "error");
    }
  };

  return (
    <Screen contentStyle={{ gap: 18, paddingTop: 20 }}>
      <TopBarBrand />

      <View style={{ marginTop: 14, gap: 6 }}>
        <AppText variant="display">Masuk</AppText>
        <AppText variant="body" color={colors.muted}>
          Catat siapa menyewa mobil apa, kapan, dan sudah dibayar berapa.
        </AppText>
      </View>

      {configError ? (
        <InfoBanner tone="danger" title="Konfigurasi diperlukan" message={configError} />
      ) : null}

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
          error={error || undefined}
          onSubmitEditing={() => void submit()}
          returnKeyType="done"
        />
        <Button
          label="Masuk"
          size="lg"
          icon="log-in-outline"
          loading={busy === "form"}
          disabled={Boolean(busy) && busy !== "form"}
          onPress={() => void submit()}
        />
      </Card>

      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <AppText variant="caption" color={colors.subtle}>
          atau masuk cepat dengan akun demo
        </AppText>
        <View style={styles.line} />
      </View>

      <View style={{ gap: 10 }}>
        <Card onPress={() => void demo("owner")}>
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
              {busy === "owner" ? (
                <ActivityIndicator size="small" color={colors.primaryDark} />
              ) : (
                <AppText variant="smallStrong" color={colors.primaryDark}>
                  Masuk
                </AppText>
              )}
            </View>
          </View>
        </Card>
        <Card onPress={() => void demo("employee")}>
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
              {busy === "employee" ? (
                <ActivityIndicator size="small" color={colors.muted} />
              ) : (
                <AppText variant="smallStrong" color={colors.muted}>
                  Masuk
                </AppText>
              )}
            </View>
          </View>
        </Card>
      </View>

      <InfoBanner
        tone="neutral"
        icon="key-outline"
        message={`Kata sandi semua akun demo: ${DEMO_PASSWORD}. Data tersimpan di Supabase dan membutuhkan internet.`}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
