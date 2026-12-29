import type { BookingStatus, CarStatus, PaymentMethod, PaymentStatus, PaymentType, PlanId } from "./types";

export const CAR_STATUS_LABEL: Record<CarStatus, string> = {
  tersedia: "Tersedia",
  disewa: "Disewa",
  servis: "Servis",
  arsip: "Arsip",
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  menunggu_bayar: "Menunggu Bayar",
  akan_datang: "Akan Datang",
  sedang_berjalan: "Sedang Berjalan",
  selesai: "Selesai",
  batal: "Batal",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  belum_bayar: "Belum Bayar",
  dp: "DP",
  lunas: "Lunas",
  refund: "Refund",
};

export const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  dp: "DP",
  pelunasan: "Pelunasan",
  deposit: "Deposit",
  refund: "Refund",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  transfer: "Transfer",
  tunai: "Tunai",
  qris: "QRIS",
};

export const PLAN_LABEL: Record<PlanId, string> = {
  free: "Free",
  trial: "Pro Trial",
  pro: "Pro",
};

export const TRANSMISSION_OPTIONS = ["Matic", "Manual"] as const;
export const FUEL_OPTIONS = ["Bensin", "Diesel", "Listrik", "Hybrid"] as const;
