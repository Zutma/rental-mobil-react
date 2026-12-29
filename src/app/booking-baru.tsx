import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, CarStatus as CarStatusBadge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Calendar";
import { Card, Divider } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { OptionSelect } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input, SearchBar } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { isCarAvailable } from "@/domain/availability";
import { ADDON_DELIVERY_FEE, DP_PERCENT } from "@/domain/constants";
import { addDays, atTime, daysBetween, toDate } from "@/domain/date";
import {
  formatDateRange,
  formatPhone,
  formatRupiah,
  formatTime,
  normalizePhone,
} from "@/domain/format";
import { PAYMENT_METHOD_LABEL } from "@/domain/labels";
import { initialPaymentAmount, quoteBooking } from "@/domain/pricing";
import type { Car, PaymentMethod, PaymentOption } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

const PICKUP_HOUR = 9;
const DURATION_PRESETS = [1, 2, 3, 7];

const OPTION_COPY: Record<PaymentOption, { title: string; description: string }> = {
  lunas: { title: "Lunas", description: "Bayar seluruh tagihan sekarang." },
  dp: { title: "DP 50%", description: "Bayar uang muka 50% sekarang, sisanya saat pelunasan." },
  nanti: { title: "Bayar Nanti", description: "Belum ada pembayaran. Booking berstatus Menunggu Bayar." },
};

export default function BookingBaruScreen() {
  const {
    business,
    businessCars,
    businessCustomers,
    businessBookings,
    saveCustomer,
    createBooking,
  } = useApp();
  const toast = useToast();
  const params = useLocalSearchParams<{ carId?: string; customerId?: string }>();

  const defaultStart = useMemo(() => atTime(addDays(new Date(), 1), PICKUP_HOUR), []);
  const [startAt, setStartAt] = useState<Date>(defaultStart);
  const [endAt, setEndAt] = useState<Date>(addDays(defaultStart, 3));
  const [carId, setCarId] = useState<string | undefined>(() =>
    params.carId && businessCars.some((c) => c.id === params.carId) ? params.carId : undefined,
  );
  const [customerId, setCustomerId] = useState<string | undefined>(() =>
    params.customerId && businessCustomers.some((c) => c.id === params.customerId)
      ? params.customerId
      : undefined,
  );
  const [addonDelivery, setAddonDelivery] = useState(false);
  const [pickupLocation, setPickupLocation] = useState(business?.address ?? "");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("transfer");
  const [initialOption, setInitialOption] = useState<PaymentOption>("dp");
  const [depositPaid, setDepositPaid] = useState(false);
  const [formError, setFormError] = useState("");

  // Date sheet
  const [dateOpen, setDateOpen] = useState(false);
  const [draftStart, setDraftStart] = useState<Date | undefined>(undefined);
  const [draftEnd, setDraftEnd] = useState<Date | undefined>(undefined);
  const [picking, setPicking] = useState<"start" | "end">("start");

  // Car sheet
  const [carOpen, setCarOpen] = useState(false);

  // Customer sheet
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickError, setQuickError] = useState("");

  const selectedCar = businessCars.find((c) => c.id === carId);
  const selectedCustomer = businessCustomers.find((c) => c.id === customerId);

  const quote = useMemo(
    () =>
      selectedCar
        ? quoteBooking({
            pricePerDay: selectedCar.pricePerDay,
            startAt,
            endAt,
            addonDelivery,
          })
        : null,
    [addonDelivery, endAt, selectedCar, startAt],
  );

  const dateRangeValid = toDate(endAt).getTime() > toDate(startAt).getTime();
  const carUnavailable = Boolean(
    selectedCar && !isCarAvailable(selectedCar, businessBookings, startAt, endAt),
  );

  const activeCars = useMemo(
    () => businessCars.filter((c) => c.status !== "arsip"),
    [businessCars],
  );
  const availableCars = useMemo(
    () => activeCars.filter((car) => isCarAvailable(car, businessBookings, startAt, endAt)),
    [activeCars, businessBookings, endAt, startAt],
  );

  const initialAmount = quote
    ? initialPaymentAmount(dateRangeValid ? initialOption : "nanti", quote.totalBill)
    : 0;
  const depositAmount = depositPaid && selectedCar ? Math.max(0, selectedCar.deposit) : 0;
  const payNow = initialAmount + depositAmount;
  const remaining = quote ? Math.max(0, quote.totalBill - initialAmount) : 0;

  // ---------- Date sheet handlers ----------
  const openDateSheet = () => {
    setDraftStart(startAt);
    setDraftEnd(endAt);
    setPicking("end");
    setDateOpen(true);
  };

  const handleSelectDate = (date: Date) => {
    if (picking === "start" || !draftStart) {
      setDraftStart(date);
      setDraftEnd(undefined);
      setPicking("end");
      return;
    }
    if (daysBetween(draftStart, date) <= 0) {
      if (daysBetween(draftStart, date) === 0) {
        setDraftEnd(addDays(draftStart, 1));
        return;
      }
      setDraftStart(date);
      setDraftEnd(undefined);
      setPicking("end");
      return;
    }
    setDraftEnd(date);
  };

  const applyDates = () => {
    if (!draftStart || !draftEnd) return;
    setStartAt(atTime(draftStart, PICKUP_HOUR));
    setEndAt(atTime(draftEnd, PICKUP_HOUR));
    setFormError("");
    setDateOpen(false);
  };

  const pickPreset = (days: number) => {
    const base = draftStart ?? toDate(startAt);
    setDraftStart(base);
    setDraftEnd(addDays(base, days));
  };

  const draftDays =
    draftStart && draftEnd ? Math.max(0, daysBetween(draftStart, draftEnd)) : 0;

  // ---------- Customer sheet handlers ----------
  const openCustomerSheet = () => {
    setCustomerQuery("");
    setQuickAddOpen(false);
    setQuickError("");
    setCustomerOpen(true);
  };

  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    return [...businessCustomers]
      .sort((a, b) => Number(Boolean(a.isBlacklisted)) - Number(Boolean(b.isBlacklisted)))
      .filter((c) =>
        q ? `${c.name} ${c.phone} ${c.email ?? ""}`.toLowerCase().includes(q) : true,
      );
  }, [businessCustomers, customerQuery]);

  const submitQuickAdd = () => {
    setQuickError("");
    if (quickName.trim().length < 2) {
      setQuickError("Nama pelanggan minimal 2 karakter.");
      return;
    }
    if (normalizePhone(quickPhone).length < 9) {
      setQuickError("Nomor WhatsApp minimal 9 digit.");
      return;
    }
    const result = saveCustomer({ name: quickName, phone: quickPhone });
    if (!result.ok || !result.id) {
      setQuickError(result.error ?? "Gagal menambahkan pelanggan.");
      toast.show(result.error ?? "Gagal menambahkan pelanggan.", "error");
      return;
    }
    setCustomerId(result.id);
    setQuickName("");
    setQuickPhone("");
    setQuickAddOpen(false);
    setCustomerOpen(false);
    setFormError("");
    toast.show("Pelanggan baru ditambahkan dan dipilih.");
  };

  // ---------- Submit ----------
  const submit = () => {
    setFormError("");
    if (!selectedCar) {
      setFormError("Pilih mobil terlebih dahulu.");
      return;
    }
    if (carUnavailable) {
      setFormError("Mobil tidak tersedia pada jadwal tersebut. Pilih mobil atau tanggal lain.");
      return;
    }
    if (!selectedCustomer) {
      setFormError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (selectedCustomer.isBlacklisted) {
      setFormError("Pelanggan berstatus blacklist dan tidak dapat dibuatkan booking.");
      return;
    }
    if (!dateRangeValid) {
      setFormError("Tanggal kembali harus setelah tanggal ambil.");
      return;
    }
    const result = createBooking({
      carId: selectedCar.id,
      customerId: selectedCustomer.id,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      addonDelivery,
      pickupLocation: pickupLocation.trim() || undefined,
      notes: notes.trim() || undefined,
      initialOption,
      paymentMethod: initialOption === "nanti" ? undefined : paymentMethod,
      depositPaid,
    });
    if (!result.ok || !result.id) {
      setFormError(result.error ?? "Gagal membuat booking.");
      toast.show(result.error ?? "Gagal membuat booking.", "error");
      return;
    }
    toast.show("Booking berhasil dibuat.");
    router.replace(`/booking-detail/${result.id}?baru=1`);
  };

  return (
    <Screen
      footer={
        <Button
          label="Simpan Booking"
          icon="arrow-forward"
          iconRight={undefined}
          size="lg"
          onPress={submit}
        />
      }
    >
      <AppHeader
        title="Buat Booking"
        subtitle="Atur jadwal, mobil, pelanggan, dan pembayaran"
      />

      {/* ---------- Jadwal ---------- */}
      <Card style={{ gap: 8 }}>
        <View style={styles.sectionHead}>
          <IconBox name="calendar-outline" size={34} iconSize={18} />
          <AppText variant="h3" style={{ flex: 1 }}>
            Jadwal sewa
          </AppText>
          <Button
            label="Ubah"
            variant="outline"
            size="sm"
            fullWidth={false}
            icon="calendar-outline"
            onPress={openDateSheet}
          />
        </View>
        <Pressable
          onPress={openDateSheet}
          accessibilityRole="button"
          accessibilityLabel={`Jadwal sewa ${formatDateRange(startAt, endAt)}. Ketuk untuk mengubah.`}
          style={({ pressed }) => [styles.pickerBox, pressed ? { opacity: 0.85 } : null]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong">
              {formatDateRange(startAt, endAt)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {dateRangeValid ? daysBetween(startAt, endAt) : 0} hari · ambil & kembali pukul{" "}
              {formatTime(startAt)}
            </AppText>
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.muted} />
        </Pressable>
      </Card>

      {/* ---------- Mobil ---------- */}
      <Card style={{ gap: 8 }}>
        <View style={styles.sectionHead}>
          <IconBox name="car-sport-outline" size={34} iconSize={18} />
          <AppText variant="h3" style={{ flex: 1 }}>
            Pilih mobil
          </AppText>
          <Badge
            label={`${availableCars.length} tersedia`}
            tone={availableCars.length > 0 ? "success" : "danger"}
            size="sm"
          />
        </View>

        <Pressable
          onPress={() => setCarOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={
            selectedCar
              ? `Mobil dipilih ${selectedCar.brand} ${selectedCar.model}. Ketuk untuk mengganti.`
              : "Pilih mobil"
          }
          style={({ pressed }) => [
            styles.pickerBox,
            selectedCar && carUnavailable ? { borderColor: colors.danger } : null,
            pressed ? { opacity: 0.85 } : null,
          ]}
        >
          {selectedCar ? (
            <>
              <CarPhoto
                car={selectedCar}
                height={52}
                rounded={10}
                style={{ width: 66 }}
                contentFit={selectedCar.photoKey ? "cover" : "contain"}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {selectedCar.brand} {selectedCar.model}
                </AppText>
                <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                  {selectedCar.plate} · {formatRupiah(selectedCar.pricePerDay)}/hari
                </AppText>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </>
          ) : (
            <>
              <View style={styles.placeholderIcon}>
                <Ionicons name="car-outline" size={22} color={colors.primaryDark} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">Pilih mobil yang tersedia</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Hanya mobil yang tidak bentrok jadwal dapat dipilih
                </AppText>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </>
          )}
        </Pressable>

        {selectedCar && carUnavailable ? (
          <InfoBanner
            tone="danger"
            icon="alert-circle-outline"
            message={
              selectedCar.status === "servis"
                ? "Mobil ini sedang dalam servis. Pilih mobil lain."
                : "Mobil ini sudah dibooking pada jadwal tersebut. Pilih mobil atau tanggal lain."
            }
          />
        ) : selectedCar ? (
          <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
            {selectedCar.transmission} · {selectedCar.seats} kursi · deposit{" "}
            {formatRupiah(selectedCar.deposit)}
          </AppText>
        ) : null}
      </Card>

      {/* ---------- Pelanggan ---------- */}
      <Card style={{ gap: 8 }}>
        <View style={styles.sectionHead}>
          <IconBox name="person-outline" size={34} iconSize={18} />
          <AppText variant="h3" style={{ flex: 1 }}>
            Pelanggan
          </AppText>
          {selectedCustomer?.isBlacklisted ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
        </View>

        <Pressable
          onPress={openCustomerSheet}
          accessibilityRole="button"
          accessibilityLabel={
            selectedCustomer
              ? `Pelanggan dipilih ${selectedCustomer.name}. Ketuk untuk mengganti.`
              : "Pilih pelanggan"
          }
          style={({ pressed }) => [
            styles.pickerBox,
            selectedCustomer?.isBlacklisted ? { borderColor: colors.danger } : null,
            pressed ? { opacity: 0.85 } : null,
          ]}
        >
          {selectedCustomer ? (
            <>
              <Avatar
                name={selectedCustomer.name}
                size={40}
                tone={selectedCustomer.isBlacklisted ? "neutral" : "tint"}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {selectedCustomer.name}
                </AppText>
                <AppText variant="caption" color={colors.muted}>
                  {formatPhone(selectedCustomer.phone)}
                </AppText>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </>
          ) : (
            <>
              <View style={styles.placeholderIcon}>
                <Ionicons name="person-add-outline" size={21} color={colors.primaryDark} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">Pilih atau tambah pelanggan</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Cari pelanggan lama atau tambah cepat dengan nama & nomor WA
                </AppText>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </>
          )}
        </Pressable>

        {selectedCustomer?.isBlacklisted ? (
          <InfoBanner
            tone="danger"
            icon="ban-outline"
            message="Pelanggan ini berstatus blacklist. Pilih pelanggan lain atau hapus blacklist dari halaman detail pelanggan."
          />
        ) : null}
      </Card>

      {/* ---------- Tambahan ---------- */}
      <Card style={{ gap: 12 }}>
        <View style={styles.sectionHead}>
          <IconBox name="sparkles-outline" size={34} iconSize={18} />
          <AppText variant="h3" style={{ flex: 1 }}>
            Layanan tambahan
          </AppText>
        </View>

        <Checkbox
          checked={addonDelivery}
          onChange={setAddonDelivery}
          label={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="smallStrong">Antar-jemput mobil</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Mobil diantar ke lokasi pelanggan dan diambil kembali saat check-in.
                </AppText>
              </View>
              <Badge label={`+${formatRupiah(ADDON_DELIVERY_FEE)}`} tone="primary" size="sm" />
            </View>
          }
        />

        {addonDelivery ? (
          <Input
            label="Alamat antar-jemput"
            placeholder="Contoh: Jl. Kemang Raya No. 18, Jakarta Selatan"
            value={pickupLocation}
            onChangeText={setPickupLocation}
            icon="location-outline"
            multiline
          />
        ) : null}

        <Input
          label="Catatan booking (opsional)"
          placeholder="Contoh: pelanggan minta dihubungi 30 menit sebelum ambil"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {/* ---------- Pembayaran ---------- */}
      <Card style={{ gap: 14 }}>
        <View style={styles.sectionHead}>
          <IconBox name="card-outline" size={34} iconSize={18} />
          <AppText variant="h3" style={{ flex: 1 }}>
            Pembayaran
          </AppText>
        </View>

        <View style={{ gap: 6 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Metode pembayaran
          </AppText>
          <OptionSelect
            options={(["transfer", "tunai", "qris"] as PaymentMethod[]).map((m) => ({
              value: m,
              label: PAYMENT_METHOD_LABEL[m],
            }))}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />
        </View>

        <View style={{ gap: 8 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Opsi pembayaran
          </AppText>
          {(["lunas", "dp", "nanti"] as PaymentOption[]).map((option) => {
            const active = initialOption === option;
            const amount = quote
              ? initialPaymentAmount(option, quote.totalBill)
              : 0;
            return (
              <Pressable
                key={option}
                onPress={() => setInitialOption(option)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${OPTION_COPY[option].title}. ${OPTION_COPY[option].description}`}
                style={[styles.optionCard, active ? styles.optionCardActive : null]}
              >
                <View style={[styles.radioOuter, active ? { borderColor: colors.primary } : null]}>
                  {active ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallStrong" color={active ? colors.primaryDark : colors.text}>
                    {OPTION_COPY[option].title}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {OPTION_COPY[option].description}
                  </AppText>
                </View>
                {quote ? (
                  <AppText variant="smallStrong" color={active ? colors.primaryDark : colors.text}>
                    {option === "nanti"
                      ? "Rp0"
                      : option === "dp"
                        ? `${Math.round(DP_PERCENT * 100)}% · ${formatRupiah(amount)}`
                        : formatRupiah(amount)}
                  </AppText>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {selectedCar && selectedCar.deposit > 0 ? (
          <View style={styles.depositBox}>
            <Checkbox
              checked={depositPaid}
              onChange={setDepositPaid}
              label={
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallStrong">
                    Bayar deposit jaminan sekarang ({formatRupiah(selectedCar.deposit)})
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    Deposit ditahan terpisah, tidak dihitung sebagai pendapatan, dan dikembalikan
                    setelah dikurangi biaya tambahan saat check-in.
                  </AppText>
                </View>
              }
            />
          </View>
        ) : null}
      </Card>

      {/* ---------- Rincian ---------- */}
      <Card style={{ gap: 9 }}>
        <AppText variant="h3">Rincian pembayaran</AppText>
        {quote && selectedCar ? (
          <>
            <SummaryLine
              label={`Sewa ${quote.days} hari (${formatRupiah(quote.pricePerDay)}/hari)`}
              value={formatRupiah(quote.rentalSubtotal)}
            />
            <SummaryLine
              label="Antar-jemput mobil"
              value={addonDelivery ? formatRupiah(quote.addonFee) : "Tidak dipilih"}
              muted={!addonDelivery}
            />
            <Divider />
            <SummaryLine label="Total tagihan" value={formatRupiah(quote.totalBill)} strong />
            <SummaryLine
              label={
                initialOption === "lunas"
                  ? `Dibayar sekarang (Lunas · ${PAYMENT_METHOD_LABEL[paymentMethod]})`
                  : initialOption === "dp"
                    ? `Dibayar sekarang (DP 50% · ${PAYMENT_METHOD_LABEL[paymentMethod]})`
                    : "Dibayar sekarang"
              }
              value={formatRupiah(initialAmount)}
              valueColor={initialAmount > 0 ? colors.success : colors.muted}
            />
            {depositAmount > 0 ? (
              <SummaryLine
                label="Deposit jaminan (ditahan terpisah)"
                value={formatRupiah(depositAmount)}
                valueColor={colors.info}
              />
            ) : null}
            <View style={styles.totalNowBox}>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">Total dibayar sekarang</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {payNow > 0
                    ? `Termasuk deposit ${formatRupiah(depositAmount)}`
                    : "Belum ada pembayaran di muka"}
                </AppText>
              </View>
              <AppText variant="title" color={colors.primaryDark}>
                {formatRupiah(payNow)}
              </AppText>
            </View>
            <SummaryLine
              label="Sisa tagihan setelah ini"
              value={formatRupiah(remaining)}
              valueColor={remaining > 0 ? colors.warning : colors.success}
            />
          </>
        ) : (
          <AppText variant="small" color={colors.muted}>
            Pilih mobil untuk melihat estimasi biaya sewa. Harga dihitung otomatis berdasarkan
            jumlah hari dan layanan tambahan.
          </AppText>
        )}
      </Card>

      {initialOption === "nanti" && quote ? (
        <InfoBanner
          tone="warning"
          icon="time-outline"
          title="Booking berstatus Menunggu Bayar"
          message={`Belum ada pembayaran di muka. Catat DP atau pelunasan sebelum check-out. Tagihan ${formatRupiah(quote.totalBill)}.`}
        />
      ) : null}

      {initialOption === "dp" && quote ? (
        <InfoBanner
          tone="info"
          icon="information-circle-outline"
          message={`DP 50% sebesar ${formatRupiah(initialAmount)} dicatat sekarang, sisa ${formatRupiah(remaining)} dapat dilunasi sebelum atau saat check-out.`}
        />
      ) : null}

      {formError ? (
        <InfoBanner tone="danger" title="Belum bisa menyimpan booking" message={formError} />
      ) : null}

      {/* ================= Sheet: Tanggal ================= */}
      <BottomSheet
        visible={dateOpen}
        onClose={() => setDateOpen(false)}
        title="Pilih Tanggal Sewa"
        subtitle="Ketuk tanggal ambil, lalu ketuk tanggal kembali"
        footer={
          <Button
            label="Terapkan Tanggal"
            icon="checkmark-outline"
            disabled={!draftStart || !draftEnd}
            onPress={applyDates}
          />
        }
      >
        <View style={styles.dateSummary}>
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Diambil
            </AppText>
            <AppText variant="bodyStrong">
              {draftStart ? formatDateRange(draftStart, draftStart) : "Pilih tanggal"}
            </AppText>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.muted} />
          <View style={{ flex: 1, gap: 1, alignItems: "flex-end" }}>
            <AppText variant="caption" color={colors.muted}>
              Kembali
            </AppText>
            <AppText variant="bodyStrong" color={draftEnd ? colors.text : colors.subtle}>
              {draftEnd ? formatDateRange(draftEnd, draftEnd) : "Pilih tanggal"}
            </AppText>
          </View>
        </View>

        {draftDays > 0 ? (
          <View style={styles.durationBadge}>
            <Ionicons name="time-outline" size={15} color={colors.primaryDark} />
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Durasi {draftDays} hari · ambil & kembali pukul {String(PICKUP_HOUR).padStart(2, "0")}.00 WIB
            </AppText>
          </View>
        ) : null}

        <Calendar
          selectedStart={draftStart}
          selectedEnd={draftEnd}
          anchor={startAt}
          minDate={new Date()}
          onSelectDate={handleSelectDate}
        />

        <View style={{ gap: 6 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Durasi cepat
          </AppText>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {DURATION_PRESETS.map((days) => {
              const active = draftDays === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => pickPreset(days)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih durasi ${days} hari`}
                  style={[styles.presetChip, active ? styles.presetChipActive : null]}
                >
                  <AppText
                    variant="smallStrong"
                    color={active ? colors.primaryDark : colors.muted}
                  >
                    {days} hari
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
            Tanggal mulai paling cepat hari ini. Semua sewa dimulai dan dikembalikan pukul 09.00 WIB.
          </AppText>
        </View>
      </BottomSheet>

      {/* ================= Sheet: Mobil ================= */}
      <BottomSheet
        visible={carOpen}
        onClose={() => setCarOpen(false)}
        title="Pilih Mobil"
        subtitle={`${availableCars.length} dari ${activeCars.length} mobil tersedia · ${formatDateRange(startAt, endAt)}`}
      >
        {activeCars.length === 0 ? (
          <EmptyState
            icon="car-outline"
            title="Belum ada mobil aktif"
            description="Tambahkan mobil ke armada terlebih dahulu dari menu Mobil."
          />
        ) : (
          activeCars.map((car) => {
            const available = isCarAvailable(car, businessBookings, startAt, endAt);
            const active = car.id === carId;
            return (
              <CarOption
                key={car.id}
                car={car}
                available={available}
                active={active}
                onPress={() => {
                  if (!available) return;
                  setCarId(car.id);
                  setCarOpen(false);
                  setFormError("");
                }}
              />
            );
          })
        )}
      </BottomSheet>

      {/* ================= Sheet: Pelanggan ================= */}
      <BottomSheet
        visible={customerOpen}
        onClose={() => setCustomerOpen(false)}
        title="Pilih Pelanggan"
        subtitle={`${businessCustomers.length} pelanggan terdaftar`}
      >
        <SearchBar
          value={customerQuery}
          onChangeText={setCustomerQuery}
          placeholder="Cari nama, nomor HP, atau email"
        />

        {quickAddOpen ? (
          <Card style={{ gap: 10, backgroundColor: colors.tint, borderColor: colors.tintStrong }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="person-add-outline" size={18} color={colors.primaryDark} />
              <AppText variant="smallStrong" color={colors.primaryDark} style={{ flex: 1 }}>
                Tambah pelanggan cepat
              </AppText>
            </View>
            <Input
              label="Nama pelanggan"
              placeholder="Contoh: Reza Mahendra"
              value={quickName}
              onChangeText={(text) => {
                setQuickName(text);
                setQuickError("");
              }}
              autoCapitalize="words"
            />
            <Input
              label="Nomor WhatsApp"
              placeholder="0812 3456 7890"
              value={quickPhone}
              onChangeText={(text) => {
                setQuickPhone(text);
                setQuickError("");
              }}
              keyboardType="phone-pad"
            />
            {quickError ? (
              <AppText variant="caption" color={colors.danger}>
                {quickError}
              </AppText>
            ) : null}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                label="Simpan & Pilih"
                size="sm"
                icon="checkmark-outline"
                style={{ flex: 1 }}
                onPress={submitQuickAdd}
              />
              <Button
                label="Batal"
                variant="outline"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => {
                  setQuickAddOpen(false);
                  setQuickError("");
                }}
              />
            </View>
          </Card>
        ) : (
          <Button
            label="Tambah Pelanggan Baru"
            variant="outline"
            icon="person-add-outline"
            size="sm"
            onPress={() => setQuickAddOpen(true)}
          />
        )}

        {filteredCustomers.length === 0 ? (
          <View style={{ paddingVertical: 10 }}>
            <EmptyState
              icon="people-outline"
              title={customerQuery ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
              description={
                customerQuery
                  ? "Coba kata kunci lain atau tambahkan pelanggan baru."
                  : "Tambah pelanggan cepat dengan nama dan nomor WhatsApp."
              }
            />
          </View>
        ) : (
          filteredCustomers.map((customer) => {
            const active = customer.id === customerId;
            const blocked = Boolean(customer.isBlacklisted);
            return (
              <Pressable
                key={customer.id}
                onPress={() => {
                  if (blocked) return;
                  setCustomerId(customer.id);
                  setCustomerOpen(false);
                  setFormError("");
                }}
                disabled={blocked}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: blocked }}
                accessibilityLabel={`${customer.name}, ${formatPhone(customer.phone)}${blocked ? ", blacklist" : ""}`}
                style={({ pressed }) => [
                  styles.customerRow,
                  active ? { borderColor: colors.primary, backgroundColor: colors.tint } : null,
                  blocked ? { opacity: 0.55 } : null,
                  pressed ? { opacity: 0.8 } : null,
                ]}
              >
                <Avatar name={customer.name} size={40} tone={blocked ? "neutral" : "tint"} />
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallStrong" numberOfLines={1}>
                    {customer.name}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {formatPhone(customer.phone)}
                  </AppText>
                </View>
                {blocked ? (
                  <Badge label="Blacklist" tone="danger" size="sm" />
                ) : active ? (
                  <Ionicons name="checkmark-circle" size={21} color={colors.primaryDark} />
                ) : null}
              </Pressable>
            );
          })
        )}
      </BottomSheet>
    </Screen>
  );
}

function SummaryLine({
  label,
  value,
  strong = false,
  muted = false,
  valueColor,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
  valueColor?: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <AppText
        variant={strong ? "bodyStrong" : "small"}
        color={muted ? colors.subtle : strong ? colors.text : colors.muted}
        style={{ flex: 1 }}
      >
        {label}
      </AppText>
      <AppText
        variant={strong ? "title" : "small"}
        color={valueColor ?? (muted ? colors.subtle : colors.text)}
      >
        {value}
      </AppText>
    </View>
  );
}

function CarOption({
  car,
  available,
  active,
  onPress,
}: {
  car: Car;
  available: boolean;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!available}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: !available }}
      accessibilityLabel={`${car.brand} ${car.model} ${car.plate}${available ? "" : ", tidak tersedia"}`}
      style={({ pressed }) => [
        styles.carOption,
        active ? { borderColor: colors.primary, backgroundColor: colors.tint } : null,
        !available ? { opacity: 0.6, backgroundColor: colors.surfaceWarm } : null,
        pressed ? { opacity: 0.82 } : null,
      ]}
    >
      <CarPhoto
        car={car}
        height={58}
        rounded={radius.sm + 2}
        style={{ width: 76 }}
        contentFit={car.photoKey ? "cover" : "contain"}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {car.brand} {car.model}
        </AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {car.plate} · {car.transmission} · {car.seats} kursi
        </AppText>
        <AppText variant="smallStrong" color={colors.primaryDark}>
          {formatRupiah(car.pricePerDay)}
          <AppText variant="caption" color={colors.muted}>
            {" "}
            /hari
          </AppText>
        </AppText>
      </View>
      <View style={{ alignItems: "flex-end", gap: 5 }}>
        {active ? (
          <Ionicons name="checkmark-circle" size={20} color={colors.primaryDark} />
        ) : null}
        {available ? (
          <CarStatusBadge status={car.status} size="sm" />
        ) : (
          <Badge
            label={car.status === "servis" ? "Servis" : "Bentrok jadwal"}
            tone="danger"
            size="sm"
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  pickerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 62,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  placeholderIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  optionCardActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  depositBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
  },
  totalNowBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
  },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  presetChip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  presetChipActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  carOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: 10,
  },
  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
});
