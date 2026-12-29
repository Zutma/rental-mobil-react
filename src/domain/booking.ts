import type { Booking, Payment, PaymentStatus } from "./types";

export interface BookingTotals {
  billDue: number;
  billPaid: number;
  remaining: number;
  billPayments: number;
  refunds: number;
  extraFee: number;
}

export const paymentsForBooking = (bookingId: string, payments: Payment[]): Payment[] =>
  payments.filter((p) => p.bookingId === bookingId);

export const bookingTotals = (booking: Booking, payments: Payment[]): BookingTotals => {
  const own = paymentsForBooking(booking.id, payments);
  const sum = (type: Payment["type"]) =>
    own.filter((p) => p.type === type).reduce((total, p) => total + p.amount, 0);

  const extraFee = booking.status === "batal" ? 0 : booking.checkin?.extraFee ?? 0;
  const billPayments = sum("dp") + sum("pelunasan");
  const refunds = sum("refund");
  const billDue = booking.totalBill + extraFee;
  const billPaid = Math.max(0, billPayments - refunds);
  const remaining = booking.status === "batal" ? 0 : Math.max(0, billDue - billPaid);

  return {
    billDue,
    billPaid,
    remaining,
    billPayments,
    refunds,
    extraFee,
  };
};

export const paymentStatusFor = (booking: Booking, payments: Payment[]): PaymentStatus => {
  const own = paymentsForBooking(booking.id, payments);
  const sum = (type: Payment["type"]) =>
    own.filter((p) => p.type === type).reduce((total, p) => total + p.amount, 0);
  const everPaid = sum("dp") + sum("pelunasan") > 0;

  if (booking.status === "batal") {
    return everPaid ? "refund" : "belum_bayar";
  }

  const totals = bookingTotals(booking, payments);
  if (totals.billDue > 0 && totals.billPaid >= totals.billDue) return "lunas";
  if (totals.billPaid > 0) return "dp";
  return "belum_bayar";
};
