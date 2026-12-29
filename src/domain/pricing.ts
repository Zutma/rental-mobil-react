import {
  ADDON_DELIVERY_FEE,
  DAY_MS,
  DP_PERCENT,
  EXTRA_KM_FEE,
  HOUR_MS,
  INCLUDED_KM_PER_DAY,
  LATE_FEE_RATE_PER_HOUR,
} from "./constants";
import { toDate } from "./date";
import type { PaymentOption } from "./types";

export interface BookingQuoteInput {
  pricePerDay: number;
  startAt: Date | string;
  endAt: Date | string;
  addonDelivery: boolean;
}

export interface BookingQuote {
  days: number;
  rentalSubtotal: number;
  addonFee: number;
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
  addonDelivery,
}: BookingQuoteInput): BookingQuote => {
  const days = billableDays(startAt, endAt);
  const rentalSubtotal = days * pricePerDay;
  const addonFee = addonDelivery ? ADDON_DELIVERY_FEE : 0;
  return {
    days,
    rentalSubtotal,
    addonFee,
    totalBill: rentalSubtotal + addonFee,
    pricePerDay,
  };
};

export const initialPaymentAmount = (option: PaymentOption, totalBill: number): number => {
  if (option === "lunas") return totalBill;
  if (option === "dp") return Math.round(totalBill * DP_PERCENT);
  return 0;
};

export interface CheckinFeeInput {
  pricePerDay: number;
  durationDays: number;
  startOdometer: number;
  endOdometer: number;
  scheduledEndAt: string | number | Date;
  actualReturnAt: string | number | Date;
  fuelFee: number;
  damageFee: number;
  depositHeld: number;
}

export interface CheckinFeeResult {
  lateHours: number;
  lateFee: number;
  extraKm: number;
  extraKmFee: number;
  totalAdditional: number;
  depositUsed: number;
  depositReturned: number;
}

export const calculateCheckinFees = ({
  pricePerDay,
  durationDays,
  startOdometer,
  endOdometer,
  scheduledEndAt,
  actualReturnAt,
  fuelFee,
  damageFee,
  depositHeld,
}: CheckinFeeInput): CheckinFeeResult => {
  const lateMs = toDate(actualReturnAt).getTime() - toDate(scheduledEndAt).getTime();
  const lateHours = lateMs > 0 ? lateMs / HOUR_MS : 0;
  const lateFee =
    lateHours > 0
      ? Math.round(Math.min(pricePerDay, Math.ceil(lateHours) * pricePerDay * LATE_FEE_RATE_PER_HOUR))
      : 0;

  const includedKm = INCLUDED_KM_PER_DAY * Math.max(1, durationDays);
  const drivenKm = Math.max(0, endOdometer - startOdometer);
  const extraKm = Math.max(0, drivenKm - includedKm);
  const extraKmFee = extraKm * EXTRA_KM_FEE;
  const totalAdditional = Math.max(0, lateFee) + extraKmFee + Math.max(0, fuelFee) + Math.max(0, damageFee);
  const depositUsed = Math.min(Math.max(0, depositHeld), totalAdditional);
  const depositReturned = Math.max(0, depositHeld) - depositUsed;

  return {
    lateHours,
    lateFee,
    extraKm,
    extraKmFee,
    totalAdditional,
    depositUsed,
    depositReturned,
  };
};
