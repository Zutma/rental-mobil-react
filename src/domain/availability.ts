import { toDate } from "./date";
import type { Booking, Car } from "./types";

export const BLOCKING_BOOKING_STATUSES = ["menunggu_bayar", "akan_datang", "sedang_berjalan"] as const;

export const rangesOverlap = (
  aStart: string | number | Date,
  aEnd: string | number | Date,
  bStart: string | number | Date,
  bEnd: string | number | Date,
): boolean => {
  const as = toDate(aStart).getTime();
  const ae = toDate(aEnd).getTime();
  const bs = toDate(bStart).getTime();
  const be = toDate(bEnd).getTime();
  return as < be && bs < ae;
};

export const isCarAvailable = (
  car: Car,
  bookings: Booking[],
  startAt: string | number | Date,
  endAt: string | number | Date,
  ignoreBookingId?: string,
): boolean => {
  if (car.status === "servis" || car.status === "arsip") return false;
  return !bookings.some(
    (b) =>
      b.carId === car.id &&
      b.id !== ignoreBookingId &&
      (BLOCKING_BOOKING_STATUSES as readonly string[]).includes(b.status) &&
      rangesOverlap(startAt, endAt, b.startAt, b.endAt),
  );
};
