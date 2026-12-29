import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, CarStatusBadge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Calendar } from "@/components/ui/Calendar";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input, SearchBar } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { isCarAvailable } from "@/domain/availability";
import { atTime, addDays, startOfDay } from "@/domain/date";
import {
  formatDateRange,
  formatPhone,
  formatRupiah,
  formatTime,
} from "@/domain/format";
import { quoteBooking } from "@/domain/pricing";
import type { Car, Customer } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

const PICKUP_HOUR = 9;

export default function BookingBaruScreen() {
  const params = useLocalSearchParams<{ customerId?: string }>();
  const {
    businessCars,
    businessCustomers,
    businessBookings,
    saveCustomer,
    createBooking,
  } = useApp();
  const toast = useToast();

  const preCustomer = params.customerId
    ? businessCustomers.find((c) => c.id === params.customerId && !c.isBlacklisted)
    : undefined;

  const [customerId, setCustomerId] = useState(preCustomer?.id ?? "");
  const [carId, setCarId] = useState("");
  const [notes, setNotes] = useState("");

  const defaultStart = useMemo(() => atTime(addDays(new Date(), 1), PICKUP_HOUR), []);
  const [startAt, setStartAt] = useState<Date>(defaultStart);
  const [endAt, setEndAt] = useState<Date>(addDays(defaultStart, 3));

  const [customerSheet, setCustomerSheet] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [quickAdd, setQuickAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [quickError, setQuickError] = useState("");

  const [carSheet, setCarSheet] = useState(false);
  const [dateSheet, setDateSheet] = useState(false);
  const [draftStart, setDraftStart] = useState<Date | undefined>(startAt);
  const [draftEnd, setDraftEnd] = useState<Date | undefined>(endAt);

  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);

  const customer = businessCustomers.find((c) => c.id === customerId);
  const car = businessCars.find((c) => c.id === carId);

  const quote = useMemo(
    () =>
      car
        ? quoteBooking({ pricePerDay: car.pricePerDay, startAt, endAt })
        : null,
    [car, startAt, endAt],
  );

  const activeCars = useMemo(
    () =>
      businessCars
        .filter((c) => c.status !== "arsip")
        .sort((a, b) => a.plate.localeCompare(b.plate)),
    [businessCars],
  );

  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    return businessCustomers
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [businessCustomers, customerQuery]);

  const draftDays =
    draftStart && draftEnd
      ? Math.round((startOfDay(draftEnd).getTime() - startOfDay(draftStart).getTime()) / 86400000)
      : 0;

  const openDateSheet = () => {
    setDraftStart(startAt);
    setDraftEnd(endAt);
    setDateSheet(true);
  };

  const handleDraftSelect = (date: Date) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(startOfDay(date));
      setDraftEnd(undefined);
      return;
    }
    if (startOfDay(date).getTime() <= startOfDay(draftStart).getTime()) {
      setDraftStart(startOfDay(date));
      setDraftEnd(undefined);
      return;
    }
    setDraftEnd(startOfDay(date));
  };

  const applyDates = () => {
    if (!draftStart || !draftEnd) return;
    const nextStart = atTime(draftStart, PICKUP_HOUR);
    const nextEnd = atTime(draftEnd, PICKUP_HOUR);
    setStartAt(nextStart);
    setEndAt(nextEnd);
    setDateSheet(false);
    setFormError("");
  };

  const selectCustomer = (item: Customer) => {
    setCustomerId(item.id);
    setCustomerSheet(false);
    setQuickAdd(false);
    setQuickError("");
    setCustomerQuery("");
    setFormError("");
  };

  const submitQuickCustomer = async () => {
    if (quickSaving) return;
    setQuickError("");
    if (newName.trim().length < 2) {
      setQuickError("Nama minimal 2 karakter.");
      return;
    }
    if (newPhone.replace(/\D/g, "").length < 9) {
      setQuickError("Nomor HP minimal 9 digit.");
      return;
    }
    setQuickSaving(true);
    const result = await saveCustomer({ name: newName, phone: newPhone });
    setQuickSaving(false);
    if (!result.ok || !result.id) {
      setQuickError(result.error ?? "Gagal menyimpan pelanggan.");
      return;
    }
    setCustomerId(result.id);
    setNewName("");
    setNewPhone("");
    setQuickAdd(false);
    setCustomerSheet(false);
    setCustomerQuery("");
    toast.show("Pelanggan ditambahkan dan dipilih.");
  };

  const selectCar = (item: Car) => {
    setCarId(item.id);
    setCarSheet(false);
    setFormError("");
  };

  const submit = async () => {
    if (saving) return;
    setFormError("");
    if (!customer) {
      setFormError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (!car) {
      setFormError("Pilih mobil terlebih dahulu.");
      return;
    }
    if (!car || !isCarAvailable(car, businessBookings, startAt, endAt)) {
      setFormError("Mobil tidak tersedia pada jadwal tersebut.");
      return;
    }
    setSaving(true);
    const result = await createBooking({
      carId: car.id,
      customerId: customer.id,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    if (!result.ok || !result.id) {
      setFormError(result.error ?? "Gagal membuat booking.");
      toast.show(result.error ?? "Gagal membuat booking.", "error");
      return;
    }
    toast.show("Booking berhasil dibuat. Catat pembayaran di halaman detail.");
    router.replace(`/booking-detail/${result.id}`);
  };

  return (
    <Screen
      footer={
        <Button
          label="Simpan Booking"
          size="lg"
          icon="checkmark-circle-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader title="Buat Booking" subtitle="Pilih pelanggan, mobil, dan jadwal sewa" />

      <Card style={{ gap: 10 }}>
        <AppText variant="label" color={colors.muted}>
          Pelanggan
        </AppText>
        {customer ? (
          <View style={styles.pickedRow}>
            <Avatar name={customer.name} size={40} />
            <View style={{ flex: 1 }}>
              <AppText variant="title">{customer.name}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {formatPhone(customer.phone)}
              </AppText>
            </View>
            <Button
              label="Ganti"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={() => setCustomerSheet(true)}
            />
          </View>
        ) : (
          <Button
            label="Pilih Pelanggan"
            variant="outline"
            icon="person-add-outline"
            onPress={() => setCustomerSheet(true)}
          />
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="label" color={colors.muted}>
          Mobil
        </AppText>
        {car ? (
          <View style={styles.pickedRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title">
                {car.brand} {car.model}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {car.plate} · {formatRupiah(car.pricePerDay)}/hari
              </AppText>
            </View>
            <Button
              label="Ganti"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={() => setCarSheet(true)}
            />
          </View>
        ) : (
          <Button
            label="Pilih Mobil"
            variant="outline"
            icon="car-sport-outline"
            onPress={() => setCarSheet(true)}
          />
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={styles.rowBetween}>
          <AppText variant="label" color={colors.muted}>
            Jadwal sewa
          </AppText>
          <Pressable onPress={openDateSheet} hitSlop={8} accessibilityRole="button">
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Ubah
            </AppText>
          </Pressable>
        </View>
        <Pressable
          onPress={openDateSheet}
          accessibilityRole="button"
          accessibilityLabel={`Jadwal sewa ${formatDateRange(startAt, endAt)}`}
          style={styles.scheduleBox}
        >
          <View style={styles.scheduleRow}>
            <Ionicons name="calendar-outline" size={17} color={colors.primaryDark} />
            <AppText variant="title">
              {formatDateRange(startAt, endAt)}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.muted}>
            {quote?.days ?? 1} hari · ambil & kembali pukul {formatTime(startAt)}
          </AppText>
        </Pressable>
      </Card>

      {car && quote ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Ringkasan Biaya</AppText>
          <View style={styles.rowBetween}>
            <AppText variant="small" color={colors.muted}>
              {formatRupiah(car.pricePerDay)} × {quote.days} hari
            </AppText>
            <AppText variant="bodyStrong">{formatRupiah(quote.rentalSubtotal)}</AppText>
          </View>
          <View style={styles.totalRow}>
            <AppText variant="title">Total tagihan</AppText>
            <AppText variant="h2" color={colors.primaryDark}>
              {formatRupiah(quote.totalBill)}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.muted}>
            Setelah disimpan, pembayaran dicatat di halaman detail booking.
          </AppText>
        </Card>
      ) : null}

      <Card style={{ gap: 8 }}>
        <Input
          label="Catatan (opsional)"
          placeholder="Contoh: lepas kunci, ambil di kantor"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {formError ? <InfoBanner tone="danger" title="Tidak dapat menyimpan" message={formError} /> : null}

      <BottomSheet
        visible={customerSheet}
        onClose={() => setCustomerSheet(false)}
        title="Pilih Pelanggan"
        maxHeight="88%"
      >
        <SearchBar
          value={customerQuery}
          onChangeText={setCustomerQuery}
          placeholder="Cari nama atau nomor HP..."
        />
        <Button
          label={quickAdd ? "Tutup Form Pelanggan Baru" : "Tambah Pelanggan Baru"}
          variant="secondary"
          icon={quickAdd ? "close-outline" : "person-add-outline"}
          onPress={() => {
            setQuickAdd((v) => !v);
            setQuickError("");
          }}
        />
        {quickAdd ? (
          <Card style={{ gap: 10 }}>
            <Input
              label="Nama lengkap"
              placeholder="Contoh: Reza Mahendra"
              value={newName}
              onChangeText={(text) => {
                setNewName(text);
                setQuickError("");
              }}
              autoCapitalize="words"
            />
            <Input
              label="Nomor HP / WhatsApp"
              placeholder="0812xxxxxxx"
              value={newPhone}
              onChangeText={(text) => {
                setNewPhone(text);
                setQuickError("");
              }}
              keyboardType="phone-pad"
            />
            {quickError ? (
              <AppText variant="caption" color={colors.danger}>
                {quickError}
              </AppText>
            ) : null}
            <Button
              label="Simpan Pelanggan"
              size="sm"
              loading={quickSaving}
              onPress={() => void submitQuickCustomer()}
            />
          </Card>
        ) : null}

        {filteredCustomers.length === 0 ? (
          <AppText variant="small" color={colors.muted} align="center" style={{ paddingVertical: 16 }}>
            Pelanggan tidak ditemukan.
          </AppText>
        ) : (
          filteredCustomers.map((item) => {
            const disabled = Boolean(item.isBlacklisted);
            return (
              <Pressable
                key={item.id}
                onPress={() => !disabled && selectCustomer(item)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ disabled, selected: item.id === customerId }}
                style={[
                  styles.pickRow,
                  item.id === customerId ? styles.pickRowActive : null,
                  disabled ? { opacity: 0.5 } : null,
                ]}
              >
                <Avatar name={item.name} size={38} />
                <View style={{ flex: 1 }}>
                  <AppText variant="title">{item.name}</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {formatPhone(item.phone)}
                  </AppText>
                </View>
                {disabled ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
              </Pressable>
            );
          })
        )}
      </BottomSheet>

      <BottomSheet
        visible={carSheet}
        onClose={() => setCarSheet(false)}
        title="Pilih Mobil"
        subtitle={`Jadwal ${formatDateRange(startAt, endAt)}`}
        maxHeight="88%"
      >
        {activeCars.length === 0 ? (
          <AppText variant="small" color={colors.muted} align="center" style={{ paddingVertical: 16 }}>
            Belum ada mobil aktif.
          </AppText>
        ) : (
          activeCars.map((item) => {
            const available = isCarAvailable(item, businessBookings, startAt, endAt);
            return (
              <Pressable
                key={item.id}
                onPress={() => available && selectCar(item)}
                disabled={!available}
                accessibilityRole="button"
                accessibilityState={{ disabled: !available, selected: item.id === carId }}
                style={[
                  styles.pickRow,
                  item.id === carId ? styles.pickRowActive : null,
                  !available ? { opacity: 0.55 } : null,
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="title">
                    {item.brand} {item.model}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {item.plate} · {formatRupiah(item.pricePerDay)}/hari
                  </AppText>
                  {!available ? (
                    <AppText variant="caption" color={colors.danger}>
                      Tidak tersedia pada jadwal ini
                    </AppText>
                  ) : null}
                </View>
                <CarStatusBadge status={item.status} size="sm" />
              </Pressable>
            );
          })
        )}
      </BottomSheet>

      <BottomSheet
        visible={dateSheet}
        onClose={() => setDateSheet(false)}
        title="Pilih Jadwal Sewa"
        subtitle="Ketuk tanggal ambil, lalu tanggal kembali"
        maxHeight="90%"
        footer={
          <Button
            label="Terapkan Jadwal"
            icon="checkmark-circle-outline"
            disabled={!draftStart || !draftEnd}
            onPress={applyDates}
          />
        }
      >
        <Calendar
          selectedStart={draftStart}
          selectedEnd={draftEnd}
          onSelectDate={handleDraftSelect}
          minDate={startOfDay(new Date())}
          anchor={startAt}
        />
        <View style={styles.scheduleBox}>
          <AppText variant="smallStrong">
            {draftStart && draftEnd
              ? `${formatDateRange(draftStart, draftEnd)} · ${draftDays} hari`
              : draftStart
                ? `${formatDateRange(draftStart, draftStart)} · pilih tanggal kembali`
                : "Pilih tanggal ambil"}
          </AppText>
          <AppText variant="caption" color={colors.muted}>
            Ambil & kembali pukul {String(PICKUP_HOUR).padStart(2, "0")}.00 WIB
          </AppText>
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pickedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  scheduleBox: {
    gap: 4,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pickRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.tint,
  },
});
