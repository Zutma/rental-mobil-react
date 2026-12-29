import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { OptionSelect } from "@/components/ui/Chips";
import { Input } from "@/components/ui/Input";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { NumericField } from "@/components/ui/NumberField";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import { DP_PERCENT } from "@/domain/constants";
import { formatRupiah } from "@/domain/format";
import { PAYMENT_METHOD_LABEL } from "@/domain/labels";
import type { Booking, PaymentMethod, PaymentType } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

type PayType = Exclude<PaymentType, "refund">;

const TYPE_LABEL: Record<PayType, string> = {
  dp: "DP",
  pelunasan: "Pelunasan",
  deposit: "Deposit",
};

interface PaymentSheetProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking;
  suggestedDeposit?: number;
}

/**
 * Mount hanya saat terlihat supaya form selalu mulai dari pilihan default
 * yang segar (tanpa effect sinkronisasi state).
 */
export function PaymentSheet(props: PaymentSheetProps) {
  if (!props.visible) return null;
  return <PaymentSheetContent {...props} />;
}

function PaymentSheetContent({
  visible,
  onClose,
  booking,
  suggestedDeposit = 0,
}: PaymentSheetProps) {
  const { businessPayments, addPayment } = useApp();
  const toast = useToast();
  const totals = useMemo(
    () => bookingTotals(booking, businessPayments),
    [booking, businessPayments],
  );

  const options = useMemo(() => {
    const list: PayType[] = [];
    if (totals.remaining > 0) {
      list.push("pelunasan");
      if (totals.billPayments === 0) list.push("dp");
    }
    list.push("deposit");
    return list;
  }, [totals.billPayments, totals.remaining]);

  const defaultAmount = (type: PayType, current: typeof totals): number => {
    if (type === "pelunasan") return current.remaining;
    if (type === "dp") {
      return Math.min(current.remaining, Math.round(booking.totalBill * DP_PERCENT));
    }
    return suggestedDeposit > 0 ? suggestedDeposit : 0;
  };

  const [type, setType] = useState<PayType>(options[0] ?? "deposit");
  const [amount, setAmount] = useState(() => defaultAmount(options[0] ?? "deposit", totals));
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const chooseType = (next: PayType) => {
    setType(next);
    setAmount(defaultAmount(next, totals));
    setError("");
  };

  const afterPayRemaining = useMemo(() => {
    if (type === "deposit") return totals.remaining;
    return Math.max(0, totals.remaining - amount);
  }, [amount, totals.remaining, type]);

  const submit = () => {
    setError("");
    if (!(amount > 0)) {
      setError("Nominal pembayaran harus lebih dari Rp0.");
      return;
    }
    if ((type === "dp" || type === "pelunasan") && amount > totals.remaining) {
      setError(`Nominal melebihi sisa tagihan (${formatRupiah(totals.remaining)}).`);
      return;
    }
    const result = addPayment({
      bookingId: booking.id,
      type,
      amount,
      method,
      note: note.trim() || undefined,
    });
    if (!result.ok) {
      setError(result.error ?? "Gagal menyimpan pembayaran.");
      toast.show(result.error ?? "Gagal menyimpan pembayaran.", "error");
      return;
    }
    toast.show(
      `${TYPE_LABEL[type]} ${formatRupiah(amount)} dicatat via ${PAYMENT_METHOD_LABEL[method]}.`,
    );
    onClose();
  };

  const payOptions = options.map((value) => ({
    value,
    label:
      value === "pelunasan"
        ? "Pelunasan"
        : value === "dp"
          ? "DP 50%"
          : "Deposit jaminan",
  }));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Catat Pembayaran"
      subtitle={`${booking.code} · ${formatRupiah(totals.remaining)} sisa tagihan`}
      footer={
        <Button
          label={`Simpan Pembayaran${amount > 0 ? ` · ${formatRupiah(amount)}` : ""}`}
          icon="wallet-outline"
          size="lg"
          onPress={submit}
        />
      }
    >
      <View style={styles.summaryBox}>
        <SummaryRow label="Total tagihan" value={formatRupiah(totals.billDue)} />
        <SummaryRow label="Sudah dibayar" value={formatRupiah(totals.billPaid)} />
        <View style={styles.boxDivider} />
        <SummaryRow
          label="Sisa tagihan"
          value={formatRupiah(totals.remaining)}
          strong
          valueColor={totals.remaining > 0 ? colors.primaryDark : colors.success}
        />
        <SummaryRow
          label="Deposit ditahan"
          value={formatRupiah(
            Math.max(0, totals.depositPaid - totals.depositUsed - totals.depositReturned),
          )}
          small
        />
      </View>

      <View style={{ gap: 6 }}>
        <AppText variant="label" style={{ marginLeft: 2 }}>
          Jenis pembayaran
        </AppText>
        <OptionSelect options={payOptions} value={type} onChange={chooseType} />
      </View>

      <NumericField
        label="Nominal"
        value={amount}
        onChange={(value) => {
          setAmount(value);
          setError("");
        }}
        placeholder="0"
        error={error}
        required
      />
      {type !== "deposit" ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: -6 }}>
          <Button
            label={type === "dp" ? "DP 50%" : "Lunasi semua"}
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={() =>
              setAmount(
                type === "dp"
                  ? Math.min(totals.remaining, Math.round(booking.totalBill * DP_PERCENT))
                  : totals.remaining,
              )
            }
          />
        </View>
      ) : (
        suggestedDeposit > 0 ? (
          <View style={{ flexDirection: "row" }}>
            <Button
              label={`Deposit mobil ${formatRupiah(suggestedDeposit)}`}
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={() => setAmount(suggestedDeposit)}
            />
          </View>
        ) : null
      )}

      <View style={{ gap: 6 }}>
        <AppText variant="label" style={{ marginLeft: 2 }}>
          Metode pembayaran
        </AppText>
        <OptionSelect
          options={(["transfer", "tunai", "qris"] as PaymentMethod[]).map((m) => ({
            value: m,
            label: PAYMENT_METHOD_LABEL[m],
          }))}
          value={method}
          onChange={setMethod}
        />
      </View>

      <Input
        label="Catatan (opsional)"
        placeholder="Contoh: transfer BCA a.n. pelanggan"
        value={note}
        onChangeText={setNote}
      />

      <View style={styles.previewBox}>
        <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
          Sisa tagihan setelah pembayaran ini
        </AppText>
        <AppText variant="bodyStrong">{formatRupiah(afterPayRemaining)}</AppText>
      </View>

      {type === "deposit" ? (
        <InfoBanner
          tone="info"
          icon="information-circle-outline"
          message="Deposit ditahan terpisah dan tidak dihitung sebagai pendapatan. Deposit dipakai untuk menutup biaya tambahan saat check-in, sisanya dikembalikan."
        />
      ) : booking.status === "menunggu_bayar" ? (
        <InfoBanner
          tone="success"
          icon="checkmark-circle-outline"
          message="Setelah pembayaran dicatat, status booking berubah menjadi Akan Datang."
        />
      ) : null}

      {booking.status === "batal" ? (
        <InfoBanner tone="danger" message="Booking yang dibatalkan tidak dapat menerima pembayaran." />
      ) : null}
    </BottomSheet>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
  small = false,
  valueColor,
}: {
  label: string;
  value: string;
  strong?: boolean;
  small?: boolean;
  valueColor?: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <AppText variant={small ? "caption" : "small"} color={colors.muted} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText
        variant={strong ? "bodyStrong" : small ? "caption" : "small"}
        color={valueColor ?? colors.text}
      >
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
    gap: 5,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  boxDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  previewBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
