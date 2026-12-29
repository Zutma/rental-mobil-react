import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet, ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox, SectionTitle } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import type { BrandModel } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initialsFrom(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "RB";
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export default function PengaturanScreen() {
  const { business, updateBusiness, updateBrands, changePassword } = useApp();
  const toast = useToast();

  // ---------- Business form ----------
  const [name, setName] = useState(business?.name ?? "");
  const [address, setAddress] = useState(business?.address ?? "");
  const [city, setCity] = useState(business?.city ?? "");
  const [postalCode, setPostalCode] = useState(business?.postalCode ?? "");
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp ?? "");
  const [email, setEmail] = useState(business?.email ?? "");
  const [logoUri, setLogoUri] = useState<string | undefined>(business?.logoUri);
  const [brands, setBrands] = useState<BrandModel[]>(() =>
    (business?.brands ?? []).map((b) => ({ ...b, models: [...b.models] })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);

  // ---------- Logo sheet ----------
  const [logoOpen, setLogoOpen] = useState(false);
  const [logoDraft, setLogoDraft] = useState<string | undefined>(undefined);

  // ---------- Password sheet ----------
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");

  // ---------- Brand sheet ----------
  const [brandOpen, setBrandOpen] = useState(false);
  const [brandIndex, setBrandIndex] = useState<number | null>(null);
  const [brandName, setBrandName] = useState("");
  const [brandModels, setBrandModels] = useState<string[]>([]);
  const [modelInput, setModelInput] = useState("");
  const [brandError, setBrandError] = useState("");
  const [brandDeleteOpen, setBrandDeleteOpen] = useState(false);

  const previewInitials = initialsFrom(name);

  // ================= Logo handlers =================
  const openLogoSheet = () => {
    setLogoDraft(logoUri);
    setLogoOpen(true);
  };

  const pickLogo = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show("Izin galeri diperlukan untuk memilih logo.", "error");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        setLogoDraft(result.assets[0].uri);
      }
    } catch {
      toast.show("Gagal membuka galeri. Coba lagi.", "error");
    }
  };

  const applyLogo = () => {
    setLogoUri(logoDraft);
    setLogoOpen(false);
    toast.show("Logo diperbarui. Tekan Simpan Pengaturan untuk menyimpan.");
  };

  // ================= Password handlers =================
  const openPwSheet = () => {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setPwError("");
    setPwOpen(true);
  };

  const submitPassword = () => {
    setPwError("");
    if (!currentPw) {
      setPwError("Masukkan kata sandi saat ini.");
      return;
    }
    if (newPw.length < 6) {
      setPwError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    const result = changePassword(currentPw, newPw);
    if (!result.ok) {
      setPwError(result.error ?? "Gagal mengubah kata sandi.");
      return;
    }
    setPwOpen(false);
    toast.show("Kata sandi berhasil diubah.");
  };

  // ================= Brand handlers =================
  const openAddBrand = () => {
    setBrandIndex(null);
    setBrandName("");
    setBrandModels([]);
    setModelInput("");
    setBrandError("");
    setBrandOpen(true);
  };

  const openEditBrand = (index: number) => {
    const brand = brands[index];
    if (!brand) return;
    setBrandIndex(index);
    setBrandName(brand.name);
    setBrandModels([...brand.models]);
    setModelInput("");
    setBrandError("");
    setBrandOpen(true);
  };

  const addModel = () => {
    const value = modelInput.trim();
    if (!value) return;
    if (brandModels.some((m) => m.toLowerCase() === value.toLowerCase())) {
      setBrandError("Tipe model tersebut sudah ada di merek ini.");
      return;
    }
    setBrandModels((prev) => [...prev, value]);
    setModelInput("");
    setBrandError("");
  };

  const removeModel = (index: number) => {
    setBrandModels((prev) => prev.filter((_, i) => i !== index));
  };

  const saveBrand = () => {
    setBrandError("");
    const cleanName = brandName.trim();
    if (cleanName.length < 2) {
      setBrandError("Nama merek minimal 2 karakter.");
      return;
    }
    if (brandModels.length === 0) {
      setBrandError("Tambahkan minimal 1 tipe model untuk merek ini.");
      return;
    }
    const duplicate = brands.some(
      (b, index) => index !== brandIndex && b.name.toLowerCase() === cleanName.toLowerCase(),
    );
    if (duplicate) {
      setBrandError("Merek dengan nama tersebut sudah ada.");
      return;
    }
    const nextBrand: BrandModel = {
      id: brandIndex !== null ? brands[brandIndex].id : `brand-${Date.now().toString(36)}`,
      name: cleanName,
      models: brandModels,
    };
    setBrands((prev) =>
      brandIndex !== null
        ? prev.map((b, index) => (index === brandIndex ? nextBrand : b))
        : [...prev, nextBrand],
    );
    setBrandOpen(false);
    toast.show(
      brandIndex !== null
        ? "Merek diperbarui. Tekan Simpan Pengaturan untuk menyimpan."
        : "Merek ditambahkan. Tekan Simpan Pengaturan untuk menyimpan.",
    );
  };

  const deleteBrand = () => {
    setBrandDeleteOpen(false);
    if (brandIndex === null) return;
    setBrands((prev) => prev.filter((_, index) => index !== brandIndex));
    setBrandOpen(false);
    toast.show("Merek dihapus dari daftar. Tekan Simpan Pengaturan untuk menyimpan.");
  };

  // ================= Save all =================
  const save = () => {
    setFormError("");
    setSaved(false);
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama bisnis minimal 2 karakter.";
    if (address.trim().length < 5) errs.address = "Alamat garasi / kantor wajib diisi.";
    if (city.trim().length < 2) errs.city = "Kota wajib diisi.";
    if (whatsapp.replace(/\D/g, "").length < 9) {
      errs.whatsapp = "Nomor WhatsApp minimal 9 digit.";
    }
    if (!EMAIL_RE.test(email.trim())) errs.email = "Format email tidak valid.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError("Periksa kembali data yang ditandai merah sebelum menyimpan.");
      return;
    }

    const bizResult = updateBusiness({
      name: name.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim() || undefined,
      whatsapp,
      email,
      logoUri,
    });
    if (!bizResult.ok) {
      setFormError(bizResult.error ?? "Gagal menyimpan pengaturan bisnis.");
      toast.show(bizResult.error ?? "Gagal menyimpan pengaturan bisnis.", "error");
      return;
    }

    const brandsResult = updateBrands(
      brands.map((b) => ({
        ...b,
        name: b.name.trim(),
        models: b.models.map((m) => m.trim()).filter(Boolean),
      })),
    );
    if (!brandsResult.ok) {
      setFormError(brandsResult.error ?? "Gagal menyimpan merek & model.");
      toast.show(brandsResult.error ?? "Gagal menyimpan merek & model.", "error");
      return;
    }

    setSaved(true);
    toast.show("Pengaturan bisnis berhasil disimpan.");
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <OwnerGate title="Pengaturan Bisnis">
      <Screen
        footer={
          <Button
            label={saved ? "Pengaturan Tersimpan" : "Simpan Pengaturan"}
            icon={saved ? "checkmark-circle-outline" : "save-outline"}
            size="lg"
            onPress={save}
          />
        }
      >
        <AppHeader
          title="Pengaturan Bisnis"
          subtitle={`Khusus pemilik · ${business?.name ?? "RentalKu"}`}
        />

        <SectionTitle title="Profil & Logo Bisnis" />
        <Card style={{ gap: 14 }}>
          <View style={styles.logoRow}>
            <View style={styles.logoPreview}>
              {logoUri ? (
                <Image source={{ uri: logoUri }} style={styles.logoImage} contentFit="cover" />
              ) : (
                <AppText variant="h2" color="#FFFFFF">
                  {previewInitials}
                </AppText>
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title" numberOfLines={1}>
                Logo {name.trim() || business?.name || "Bisnis"}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                Tampil di invoice, faktur, dan tautan undangan tim.
              </AppText>
            </View>
            <Button
              label="Ubah"
              variant="outline"
              size="sm"
              fullWidth={false}
              onPress={openLogoSheet}
            />
          </View>

          <Input
            label="Nama bisnis"
            placeholder="Contoh: Rental Budi"
            value={name}
            onChangeText={(text) => {
              setName(text);
              setErrors((e) => ({ ...e, name: "" }));
            }}
            error={errors.name}
            autoCapitalize="words"
            required
          />
          <Input
            label="Alamat garasi / kantor"
            placeholder="Nama jalan, nomor, kelurahan, kecamatan"
            value={address}
            onChangeText={(text) => {
              setAddress(text);
              setErrors((e) => ({ ...e, address: "" }));
            }}
            error={errors.address}
            multiline
            required
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Input
              label="Kota"
              placeholder="Jakarta Selatan"
              value={city}
              onChangeText={(text) => {
                setCity(text);
                setErrors((e) => ({ ...e, city: "" }));
              }}
              error={errors.city}
              autoCapitalize="words"
              containerStyle={{ flex: 1.4 }}
              required
            />
            <Input
              label="Kode pos"
              placeholder="12430"
              value={postalCode}
              onChangeText={setPostalCode}
              keyboardType="number-pad"
              containerStyle={{ flex: 1 }}
            />
          </View>
          <Input
            label="Nomor WhatsApp operasional"
            placeholder="0811 9000 2345"
            value={whatsapp}
            onChangeText={(text) => {
              setWhatsapp(text);
              setErrors((e) => ({ ...e, whatsapp: "" }));
            }}
            error={errors.whatsapp}
            keyboardType="phone-pad"
            icon="logo-whatsapp"
            hint="Dipakai pelanggan untuk menghubungi rental dan tercantum di invoice."
            required
          />
          <Input
            label="Email bisnis"
            placeholder="halo@rentalbudi.id"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setErrors((e) => ({ ...e, email: "" }));
            }}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            icon="mail-outline"
            required
          />
        </Card>

        <SectionTitle title="Keamanan Akun" />
        <Card style={{ gap: 10 }}>
          <Pressable
            onPress={openPwSheet}
            accessibilityRole="button"
            accessibilityLabel="Ganti kata sandi"
            style={({ pressed }) => [styles.menuRow, pressed ? { opacity: 0.75 } : null]}
          >
            <IconBox name="key-outline" size={40} iconSize={19} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title">Ganti Password</AppText>
              <AppText variant="caption" color={colors.muted}>
                Perbarui kata sandi akun Anda secara berkala.
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
          </Pressable>
        </Card>

        <SectionTitle
          title="Master Data Merek & Tipe"
          action="+ Merek"
          onAction={openAddBrand}
        />
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <IconBox name="car-sport-outline" size={34} iconSize={17} />
            <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
              Digunakan sebagai saran merek dan model di form Tambah/Edit Mobil.
            </AppText>
          </View>

          {brands.length === 0 ? (
            <View style={styles.brandEmpty}>
              <Ionicons name="albums-outline" size={24} color={colors.muted} />
              <AppText variant="smallStrong" align="center">
                Belum ada merek
              </AppText>
              <AppText variant="caption" color={colors.muted} align="center">
                Tambahkan merek dan tipe model agar lebih cepat saat menambah mobil baru.
              </AppText>
              <Button
                label="Tambah Merek Pertama"
                icon="add-outline"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={openAddBrand}
              />
            </View>
          ) : (
            brands.map((brand, index) => (
              <Pressable
                key={brand.id}
                onPress={() => openEditBrand(index)}
                accessibilityRole="button"
                accessibilityLabel={`Ubah merek ${brand.name}`}
                style={({ pressed }) => [styles.brandBox, pressed ? { opacity: 0.82 } : null]}
              >
                <View style={styles.brandHead}>
                  <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
                    {brand.name}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {brand.models.length} tipe
                  </AppText>
                  <Ionicons name="create-outline" size={16} color={colors.muted} />
                </View>
                <View style={styles.modelWrap}>
                  {brand.models.length > 0 ? (
                    brand.models.map((model) => (
                      <View key={model} style={styles.modelChip}>
                        <AppText variant="caption" color={colors.text} weight="semibold">
                          {model}
                        </AppText>
                      </View>
                    ))
                  ) : (
                    <AppText variant="caption" color={colors.muted}>
                      Belum ada tipe model
                    </AppText>
                  )}
                </View>
              </Pressable>
            ))
          )}
        </Card>

        {formError ? (
          <InfoBanner tone="danger" title="Belum bisa menyimpan" message={formError} />
        ) : null}

        <InfoBanner
          tone="neutral"
          icon="phone-portrait-outline"
          title="Data tersimpan lokal di perangkat"
          message="Semua perubahan pengaturan bisnis, logo, dan master merek hanya tersimpan di perangkat ini (mode demo lokal) dan hanya dapat diubah oleh pemilik bisnis."
        />

        {/* ================= Sheet: Logo ================= */}
        <BottomSheet
          visible={logoOpen}
          onClose={() => setLogoOpen(false)}
          title="Ubah Logo Bisnis"
          subtitle="Logo tampil di invoice dan halaman publik"
          footer={<Button label="Terapkan Logo" icon="checkmark-outline" onPress={applyLogo} />}
        >
          <View style={{ alignItems: "center", gap: 10 }}>
            <View style={[styles.logoPreview, { width: 96, height: 96, borderRadius: 26 }]}>
              {logoDraft ? (
                <Image source={{ uri: logoDraft }} style={styles.logoImage} contentFit="cover" />
              ) : (
                <AppText variant="display" color="#FFFFFF">
                  {previewInitials}
                </AppText>
              )}
            </View>
            <AppText variant="caption" color={colors.muted} align="center">
              {logoDraft
                ? "Foto logo akan menggantikan inisial bisnis."
                : `Tanpa foto, logo memakai inisial ${previewInitials} dari nama bisnis.`}
            </AppText>
          </View>

          <Button
            label="Pilih Foto dari Galeri"
            icon="images-outline"
            variant="secondary"
            onPress={pickLogo}
          />
          {logoDraft ? (
            <Button
              label="Hapus Foto & Pakai Inisial"
              icon="trash-outline"
              variant="outline"
              onPress={() => setLogoDraft(undefined)}
            />
          ) : null}

          <InfoBanner
            tone="info"
            icon="information-circle-outline"
            message="Perubahan logo baru tersimpan setelah Anda menekan Terapkan Logo lalu Simpan Pengaturan di halaman utama."
          />
        </BottomSheet>

        {/* ================= Sheet: Password ================= */}
        <BottomSheet
          visible={pwOpen}
          onClose={() => setPwOpen(false)}
          title="Ganti Password"
          subtitle="Masukkan kata sandi saat ini dan kata sandi baru"
          footer={
            <Button
              label="Simpan Kata Sandi Baru"
              icon="key-outline"
              onPress={submitPassword}
            />
          }
        >
          <Input
            label="Kata sandi saat ini"
            placeholder="Masukkan kata sandi saat ini"
            value={currentPw}
            onChangeText={(text) => {
              setCurrentPw(text);
              setPwError("");
            }}
            secureTextEntry
            autoCapitalize="none"
            required
          />
          <Input
            label="Kata sandi baru"
            placeholder="Minimal 6 karakter"
            value={newPw}
            onChangeText={(text) => {
              setNewPw(text);
              setPwError("");
            }}
            secureTextEntry
            autoCapitalize="none"
            hint="Gunakan kombinasi huruf dan angka yang mudah Anda ingat."
            required
          />
          <Input
            label="Konfirmasi kata sandi baru"
            placeholder="Ulangi kata sandi baru"
            value={confirmPw}
            onChangeText={(text) => {
              setConfirmPw(text);
              setPwError("");
            }}
            secureTextEntry
            autoCapitalize="none"
            required
          />
          {pwError ? <InfoBanner tone="danger" message={pwError} /> : null}
          <InfoBanner
            tone="neutral"
            icon="lock-closed-outline"
            message="Kata sandi disimpan lokal di perangkat untuk keperluan demo. Jangan gunakan kata sandi akun asli Anda."
          />
        </BottomSheet>

        {/* ================= Sheet: Merek ================= */}
        <BottomSheet
          visible={brandOpen}
          onClose={() => setBrandOpen(false)}
          title={brandIndex === null ? "Tambah Merek" : "Ubah Merek"}
          subtitle="Atur nama merek dan daftar tipe modelnya"
          footer={
            <View style={{ gap: 8 }}>
              <Button
                label={brandIndex === null ? "Tambah Merek" : "Simpan Perubahan Merek"}
                icon="checkmark-outline"
                onPress={saveBrand}
              />
              {brandIndex !== null ? (
                <Button
                  label="Hapus Merek"
                  icon="trash-outline"
                  variant="outline"
                  size="sm"
                  onPress={() => setBrandDeleteOpen(true)}
                />
              ) : null}
            </View>
          }
        >
          <Input
            label="Nama merek"
            placeholder="Contoh: Toyota"
            value={brandName}
            onChangeText={(text) => {
              setBrandName(text);
              setBrandError("");
            }}
            autoCapitalize="words"
            required
          />

          <View style={{ gap: 6 }}>
            <AppText variant="label" style={{ marginLeft: 2 }}>
              Tipe model
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <Input
                placeholder="Contoh: Avanza Veloz"
                value={modelInput}
                onChangeText={(text) => {
                  setModelInput(text);
                  setBrandError("");
                }}
                onSubmitEditing={addModel}
                returnKeyType="done"
                autoCapitalize="words"
                containerStyle={{ flex: 1 }}
              />
              <Button
                label="Tambah"
                icon="add-outline"
                variant="secondary"
                size="md"
                fullWidth={false}
                onPress={addModel}
              />
            </View>
            <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
              Ketik nama tipe lalu tekan Tambah. Anda dapat menambahkan lebih dari satu tipe.
            </AppText>
          </View>

          <View style={styles.modelWrap}>
            {brandModels.length === 0 ? (
              <View style={styles.modelEmpty}>
                <Ionicons name="pricetags-outline" size={18} color={colors.muted} />
                <AppText variant="caption" color={colors.muted}>
                  Belum ada tipe model untuk merek ini.
                </AppText>
              </View>
            ) : (
              brandModels.map((model, index) => (
                <View key={`${model}-${index}`} style={styles.modelEditChip}>
                  <AppText variant="caption" weight="semibold" color={colors.text}>
                    {model}
                  </AppText>
                  <Pressable
                    onPress={() => removeModel(index)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus tipe ${model}`}
                  >
                    <Ionicons name="close-circle" size={16} color={colors.muted} />
                  </Pressable>
                </View>
              ))
            )}
          </View>

          {brandError ? <InfoBanner tone="danger" message={brandError} /> : null}
          <InfoBanner
            tone="info"
            icon="information-circle-outline"
            message="Daftar merek dan tipe ini akan tersimpan setelah Anda menekan Simpan Pengaturan di halaman utama."
          />

          <ConfirmDialog
            visible={brandDeleteOpen}
            title="Hapus merek ini?"
            message={`Merek ${brandName || "ini"} beserta daftar tipe modelnya akan dihapus dari master data. Mobil yang sudah tercatat tidak berubah.`}
            confirmLabel="Hapus Merek"
            cancelLabel="Batal"
            tone="danger"
            icon="trash-outline"
            onCancel={() => setBrandDeleteOpen(false)}
            onConfirm={deleteBrand}
          />
        </BottomSheet>
      </Screen>
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    padding: 12,
  },
  logoPreview: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    padding: 12,
    gap: 9,
  },
  brandHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandEmpty: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
  },
  modelWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  modelChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  modelEditChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.tint,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.tintStrong,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
  },
  modelEmpty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
});
