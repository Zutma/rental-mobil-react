import type { Booking, Payment, PaymentOption, PaymentStatus } from "./types";

export const initialBookingStatus = (option: PaymentOption): "menunggu_bayar" | "akan_datang" =>
  option === "nanti" ? "menunggu_bayar" : "akan_datang";

export interface BookingTotals {
  billDue: number;
  billPaid: number;
  remaining: number;
  billPayments: number;
  depositPaid: number;
  refunds: number;
  depositUsed: number;
  depositReturned: number;
}

export const paymentsForBooking = (bookingId: string, payments: Payment[]): Payment[] =>
  payments.filter((p) => p.bookingId === bookingId);

export const bookingTotals = (booking: Booking, payments: Payment[]): BookingTotals => {
  const own = paymentsForBooking(booking.id, payments);
  const sum = (type: Payment["type"]) =>
    own.filter((p) => p.type === type).reduce((total, p) => total + p.amount, 0);

  const billPayments = sum("dp") + sum("pelunasan");
  const depositPaid = sum("deposit");
  const refunds = sum("refund");
  const depositUsed = booking.checkin?.depositUsed ?? 0;
  const depositReturned = booking.checkin?.depositReturned ?? 0;
  const additional = booking.checkin?.totalAdditional ?? 0;
  const billDue = booking.totalBill + additional;
  const billPaid = Math.max(0, billPayments - refunds + depositUsed);
  const remaining = Math.max(0, billDue - billPaid);

  return {
    billDue,
    billPaid,
    remaining,
    billPayments,
    depositPaid,
    refunds,
    depositUsed,
    depositReturned,
  };
};

export const paymentStatusFor = (booking: Booking, payments: Payment[]): PaymentStatus => {
  const own = paymentsForBooking(booking.id, payments);
  const sum = (type: Payment["type"]) =>
    own.filter((p) => p.type === type).reduce((total, p) => total + p.amount, 0);
  const everPaid = sum("dp") + sum("pelunasan") + sum("deposit") > 0;

  if (booking.status === "batal") {
    return everPaid ? "refund" : "belum_bayar";
  }

  const totals = bookingTotals(booking, payments);
  if (totals.billDue > 0 && totals.billPaid >= totals.billDue) return "lunas";
  if (totals.billPaid > 0) return "dp";
  return "belum_bayar";
};

export const docExpiryItems = (cars: { id: string; brand: string; model: string; plate: string; status?: string; documents: { stnkExpiry?: string; taxExpiry?: string; insuranceExpiry?: string } }[], now = new Date()) => {
  const items: { carId: string; label: string; plate: string; date: string; daysLeft: number }[] = [];
  const limit = 30 * 24 * 60 * 60 * 1000;
  for (const car of cars) {
    if (car.status === "arsip") continue;
    const docs: [string, string | undefined][] = [
      ["STNK", car.documents.stnkExpiry],
      ["Pajak", car.documents.taxExpiry],
      ["Asuransi", car.documents.insuranceExpiry],
    ];
    for (const [label, date] of docs) {
      if (!date) continue;
      const diff = new Date(date).getTime() - now.getTime();
      if (diff <= limit) {
        items.push({
          carId: car.id,
          label,
          plate: car.plate,
          date,
          daysLeft: Math.ceil(diff / (24 * 60 * 60 * 1000)),
        });
      }
    }
  }
  return items;
};
