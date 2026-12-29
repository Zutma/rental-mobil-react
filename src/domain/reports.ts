import { bookingTotals } from "./booking";
import { isWithin, toDate } from "./date";
import { formatDateShort } from "./format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "./labels";
import type { Booking, Car, Payment } from "./types";

export const revenueInRange = (
  payments: Payment[],
  bookings: Booking[],
  start: Date,
  endExclusive: Date,
): number => {
  let revenue = 0;
  for (const p of payments) {
    if (!isWithin(p.date, start, endExclusive)) continue;
    if (p.type === "dp" || p.type === "pelunasan") revenue += p.amount;
    else if (p.type === "refund") revenue -= p.amount;
  }
  for (const b of bookings) {
    if (b.checkin && b.checkin.depositUsed > 0 && isWithin(b.checkin.at, start, endExclusive)) {
      revenue += b.checkin.depositUsed;
    }
  }
  return revenue;
};

export interface ReportSummary {
  revenue: number;
  completedBookings: number;
  totalBookings: number;
  receivables: number;
  utilizationPercent: number;
  topCars: { carId: string; label: string; plate: string; bookings: number; revenue: number }[];
  recentPayments: Payment[];
}

export const buildReport = ({
  cars,
  bookings,
  payments,
  customers,
  start,
  endExclusive,
  now = new Date(),
}: {
  cars: Car[];
  bookings: Booking[];
  payments: Payment[];
  customers: { id: string; name: string }[];
  start: Date;
  endExclusive: Date;
  now?: Date;
}): ReportSummary => {
  const revenue = revenueInRange(payments, bookings, start, endExclusive);
  const relevantBookings = bookings.filter(
    (b) => b.status !== "batal" && toDate(b.startAt).getTime() < endExclusive.getTime() && toDate(b.endAt).getTime() >= start.getTime(),
  );
  const completed = bookings.filter(
    (b) =>
      b.status === "selesai" &&
      ((b.checkin && isWithin(b.checkin.at, start, endExclusive)) || isWithin(b.endAt, start, endExclusive)),
  );

  const receivables = bookings
    .filter((b) => b.status !== "batal")
    .reduce((total, b) => total + bookingTotals(b, payments).remaining, 0);

  const activeCars = cars.filter((c) => c.status !== "arsip");
  const periodDays = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
  const busyDays = relevantBookings.reduce((total, b) => {
    const from = Math.max(toDate(b.startAt).getTime(), start.getTime());
    const to = Math.min(toDate(b.endAt).getTime(), endExclusive.getTime());
    return total + Math.max(0, Math.round((to - from) / (24 * 60 * 60 * 1000)));
  }, 0);
  const capacity = activeCars.length * periodDays;
  const utilizationPercent = capacity > 0 ? Math.min(100, Math.round((busyDays / capacity) * 100)) : 0;

  const carMap = new Map(cars.map((c) => [c.id, c]));
  const topMap = new Map<string, { carId: string; label: string; plate: string; bookings: number; revenue: number }>();
  for (const b of relevantBookings) {
    const car = carMap.get(b.carId);
    const entry = topMap.get(b.carId) ?? {
      carId: b.carId,
      label: car ? `${car.brand} ${car.model}` : "Mobil",
      plate: car?.plate ?? "-",
      bookings: 0,
      revenue: 0,
    };
    entry.bookings += 1;
    entry.revenue += bookingTotals(b, payments).billPaid;
    topMap.set(b.carId, entry);
  }
  const topCars = [...topMap.values()].sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue).slice(0, 5);

  const recentPayments = payments
    .filter((p) => isWithin(p.date, start, endExclusive))
    .sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime())
    .slice(0, 10);

  return {
    revenue,
    completedBookings: completed.length,
    totalBookings: relevantBookings.length,
    receivables,
    utilizationPercent,
    topCars,
    recentPayments,
  };
};

export const customerLabel = (customers: { id: string; name: string }[], id: string): string =>
  customers.find((c) => c.id === id)?.name ?? "Pelanggan";

export const buildReportText = (
  periodLabel: string,
  summary: ReportSummary,
  formatRupiah: (n: number) => string,
  customers: { id: string; name: string }[],
  bookings: { id: string; code: string; customerId: string }[] = [],
  businessName = "RentalKu",
): string => {
  const bookingById = new Map(bookings.map((b) => [b.id, b]));
  const paymentLines = summary.recentPayments.map((p) => {
    const booking = p.bookingId ? bookingById.get(p.bookingId) : undefined;
    const who = booking ? customerLabel(customers, booking.customerId) : undefined;
    return `- ${formatDateShort(p.date)} · ${PAYMENT_TYPE_LABEL[p.type]} ${formatRupiah(p.amount)} · ${PAYMENT_METHOD_LABEL[p.method]}${booking ? ` · ${booking.code}` : ""}${who ? ` · ${who}` : ""}`;
  });
  const topCarLines = summary.topCars.map(
    (c, i) =>
      `${i + 1}. ${c.label} (${c.plate}) — ${c.bookings} booking · ${formatRupiah(c.revenue)}`,
  );
  const lines = [
    `Laporan ${businessName} — ${periodLabel}`,
    `Pendapatan: ${formatRupiah(summary.revenue)}`,
    `Booking selesai: ${summary.completedBookings} dari ${summary.totalBookings} booking`,
    `Piutang: ${formatRupiah(summary.receivables)}`,
    `Utilisasi armada: ${summary.utilizationPercent}%`,
    "",
    "Mobil terlaris:",
    ...(topCarLines.length > 0 ? topCarLines : ["Belum ada data booking pada periode ini."]),
    "",
    "Transaksi terbaru:",
    ...(paymentLines.length > 0 ? paymentLines : ["Belum ada transaksi pada periode ini."]),
  ];
  return lines.join("\n");
};
