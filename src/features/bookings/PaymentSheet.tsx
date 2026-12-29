import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { OptionSelect } from "@/components/ui/Chips";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { NumericField } from "@/components/ui/NumberField";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import { formatRupiah } from "@/domain/format";
import { PAYMENT_METHOD_LABEL } from "@/domain/labels";
import type { Booking, PaymentMethod } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

const METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: PAYMENT_METHOD_LABEL.transfer },
  { value: "tunai", label: PAYMENT_METHOD_LABEL.tunai },
  { value: "qris", label: PAYMENT_METHOD_LABEL.qris },
];

export function PaymentSheet({
  booking,
  visible,
  onClose,
}: {
  booking: Booking;
  visible: boolean;
  onClose: () => void;
}) {
  const { addPayment, businessPayments } = useApp();
  const toast = useToast();
  const totals = bookingTotals(booking, businessPayments);
  const [amount, setAmount] = useState(totals.remaining);
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    setError("");
    if (amount <= 0) {
      setError("Nominal pembayaran harus lebih dari Rp0.");
      return;
    }
    if (amount > totals.remaining) {
      setError(`Nominal melebihi sisa tagihan (${formatRupiah(totals.remaining)}).`);
      return;
    }
    setSaving(true);
    const result = await addPayment({
      bookingId: booking.id,
      amount,
      method,
      note: note.trim() || undefined,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Gagal mencatat pembayaran.");
      return;
    }
    toast.show(
      `Pembayaran ${formatRupiah(amount)} dicatat${amount >= totals.remaining ? " — booking lunas." : "."}`,
    );
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={saving ? () => undefined : onClose}
      title="Tambah Pembayaran"
      subtitle={`${booking.code} · sisa tagihan ${formatRupiah(totals.remaining)}`}
      maxHeight="86%"
      footer={
        <Button
          label="Simpan Pembayaran"
          icon="checkmark-circle-outline"
          size="lg"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <View style={{ gap: 14 }}>
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <AppText variant="caption" color={colors.muted}>
              Total tagihan
            </AppText>
            <AppText variant="bodyStrong">{formatRupiah(totals.billDue)}</AppText>
          </View>
          <View style={styles.summaryRow}>
            <AppText variant="caption" color={colors.muted}>
              Sudah dibayar
            </AppText>
            <AppText variant="bodyStrong">{formatRupiah(totals.billPaid)}</AppText>
          </View>
          <View style={styles.summaryRow}>
            <AppText variant="smallStrong">Sisa tagihan</AppText>
            <AppText variant="h3" color={colors.primaryDark}>
              {formatRupiah(totals.remaining)}
            </AppText>
          </View>
        </View>

        <NumericField
          label="Nominal diterima"
          value={amount}
          onChange={(value) => {
            setAmount(value);
            setError("");
          }}
          placeholder="0"
          suffix="Rp"
          required
        />
        <View style={styles.quickRow}>
          <Button
            label="Bayar 50%"
            variant="secondary"
            size="sm"
            fullWidth={false}
            style={{ flex: 1 }}
            onPress={() => {
              setAmount(Math.max(1, Math.round(totals.remaining * 0.5)));
              setError("");
            }}
          />
          <Button
            label="Bayar Lunas"
            variant="secondary"
            size="sm"
            fullWidth={false}
            style={{ flex: 1 }}
            onPress={() => {
              setAmount(totals.remaining);
              setError("");
            }}
          />
        </View>

        <View style={{ gap: 6 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Metode pembayaran
          </AppText>
          <OptionSelect options={METHOD_OPTIONS} value={method} onChange={setMethod} />
        </View>

        <Input
          label="Catatan (opsional)"
          placeholder="Contoh: transfer BCA"
          value={note}
          onChangeText={setNote}
        />

        {error ? <InfoBanner tone="danger" title="Tidak dapat menyimpan" message={error} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  quickRow: {
    flexDirection: "row",
    gap: 8,
  },
});
