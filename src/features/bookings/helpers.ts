import { formatDateRange, formatTime } from "@/domain/format";
import type { Booking } from "@/domain/types";

export const bookingCar = <T extends { id: string }>(cars: T[], id: string): T | undefined =>
  cars.find((c) => c.id === id);

export const bookingCustomer = <T extends { id: string }>(customers: T[], id: string): T | undefined =>
  customers.find((c) => c.id === id);

export const bookingScheduleText = (booking: { startAt: string; endAt: string }): string =>
  `${formatDateRange(booking.startAt, booking.endAt)} · ${formatTime(booking.startAt)}`;

export const ACTIVE_BOOKING_STATUSES = ["menunggu_bayar", "akan_datang", "sedang_berjalan"] as const;

export const isBookingActive = (status: string): boolean =>
  (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status);

export const bookingStatusRank: Record<string, number> = {
  sedang_berjalan: 0,
  akan_datang: 1,
  menunggu_bayar: 2,
  selesai: 3,
  batal: 4,
};

/** Urutan daftar booking: yang sedang berjalan/akan datang dulu, riwayat terbaru setelahnya. */
export const sortBookings = <T extends Pick<Booking, "status" | "startAt" | "createdAt">>(bookings: T[]): T[] =>
  [...bookings].sort((a, b) => {
    const rank = (bookingStatusRank[a.status] ?? 9) - (bookingStatusRank[b.status] ?? 9);
    if (rank !== 0) return rank;
    const aActive = isBookingActive(a.status);
    const bActive = isBookingActive(b.status);
    if (aActive && bActive) {
      return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

export const bookingsOverlappingDay = <
  T extends { status: string; startAt: string; endAt: string; checkin?: { at: string } },
>(
  bookings: T[],
  day: Date,
): T[] => {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0).getTime();
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 0, 0, 0).getTime();
  return bookings.filter((b) => {
    if (b.status === "batal") return false;
    const s = new Date(b.startAt).getTime();
    const e = new Date(b.endAt).getTime();
    if (s < end && e > start && b.status !== "selesai") return true;
    if (b.checkin) {
      const c = new Date(b.checkin.at).getTime();
      return c >= start && c < end;
    }
    return false;
  });
};
