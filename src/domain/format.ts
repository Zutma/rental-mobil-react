import { toDate } from "./date";

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
export const DAYS_LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export const formatNumber = (value: number): string => {
  const rounded = Math.round(Math.abs(value));
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export const formatRupiah = (value: number): string => {
  const sign = value < 0 ? "-" : "";
  return `${sign}Rp${formatNumber(value)}`;
};

export const formatDateShort = (value: string | number | Date): string => {
  const d = toDate(value);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatDateLong = (value: string | number | Date): string => {
  const d = toDate(value);
  return `${DAYS_LONG[d.getDay()]}, ${formatDateShort(d)}`;
};

export const formatTime = (value: string | number | Date): string => {
  const d = toDate(value);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}.${mm} WIB`;
};

export const formatDateTime = (value: string | number | Date): string =>
  `${formatDateShort(value)}, ${formatTime(value)}`;

export const formatMonthYear = (value: string | number | Date): string => {
  const d = toDate(value);
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatDateRange = (
  start: string | number | Date,
  end: string | number | Date,
): string => {
  const a = toDate(start);
  const b = toDate(end);
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    return `${a.getDate()} – ${b.getDate()} ${MONTHS_SHORT[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${formatDateShort(a)} – ${formatDateShort(b)}`;
};

const digitsOnly = (value: string): string => value.replace(/\D/g, "");

export const normalizePhone = (value: string): string => {
  let digits = digitsOnly(value);
  if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  return digits;
};

export const formatPhone = (value: string): string => {
  const digits = normalizePhone(value);
  if (digits.length < 8) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
};

export const toWhatsAppNumber = (value: string): string => {
  const digits = digitsOnly(value);
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return digits;
};

export const whatsappLink = (phone: string, message?: string): string => {
  const base = `https://wa.me/${toWhatsAppNumber(phone)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

export const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export const formatPlate = (plate: string): string => plate.trim().toUpperCase();

export const formatPercent = (value: number): string => `${Math.round(value)}%`;

export const relativeTime = (
  value: string | number | Date,
  now: string | number | Date = new Date(),
): string => {
  const diffMs = Math.max(0, toDate(now).getTime() - toDate(value).getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
};

export const maskNik = (nik?: string): string => {
  if (!nik) return "-";
  if (nik.length <= 6) return nik;
  return `${nik.slice(0, 4)}••••${nik.slice(-4)}`;
};
