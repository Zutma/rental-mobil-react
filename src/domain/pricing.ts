import { DAY_MS } from "./constants";
import { toDate } from "./date";

export interface BookingQuoteInput {
  pricePerDay: number;
  startAt: Date | string;
  endAt: Date | string;
}

export interface BookingQuote {
  days: number;
  rentalSubtotal: number;
  totalBill: number;
  pricePerDay: number;
}

export const billableDays = (
  startAt: string | number | Date,
  endAt: string | number | Date,
): number => {
  const diff = toDate(endAt).getTime() - toDate(startAt).getTime();
  if (diff <= 0) return 1;
  return Math.max(1, Math.round(diff / DAY_MS));
};

export const quoteBooking = ({
  pricePerDay,
  startAt,
  endAt,
}: BookingQuoteInput): BookingQuote => {
  const days = billableDays(startAt, endAt);
  const rentalSubtotal = days * pricePerDay;
  return {
    days,
    rentalSubtotal,
    totalBill: rentalSubtotal,
    pricePerDay,
  };
};
