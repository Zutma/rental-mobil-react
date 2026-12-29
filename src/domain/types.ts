export type Role = "owner" | "employee";
export type PlanId = "free" | "pro";
export type EffectivePlan = PlanId;

export type CarStatus = "tersedia" | "disewa" | "servis" | "arsip";
export type BookingStatus = "akan_datang" | "sedang_berjalan" | "selesai" | "batal";
export type PaymentStatus = "belum_bayar" | "dp" | "lunas" | "refund";
export type PaymentType = "dp" | "pelunasan" | "refund";
export type PaymentMethod = "transfer" | "tunai" | "qris";

export interface Business {
  id: string;
  name: string;
  city: string;
  address: string;
  postalCode?: string;
  whatsapp: string;
  email: string;
  logoUri?: string;
  logoInitials: string;
  plan: PlanId;
  createdAt: string;
}

export interface User {
  id: string;
  businessId?: string;
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
  status: "aktif" | "nonaktif";
  createdAt: string;
}

export interface Car {
  id: string;
  businessId: string;
  brand: string;
  model: string;
  plate: string;
  pricePerDay: number;
  status: CarStatus;
  photoUri?: string;
  photoKey?: "xpander" | "avanza";
  createdAt: string;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  address?: string;
  isBlacklisted?: boolean;
  createdAt: string;
}

export interface CheckoutRecord {
  at: string;
  odometer?: number;
  fuelPercent?: number;
  notes?: string;
}

export interface CheckinRecord {
  at: string;
  odometer?: number;
  fuelPercent?: number;
  notes?: string;
  extraFee: number;
}

export interface Payment {
  id: string;
  businessId: string;
  bookingId?: string;
  type: PaymentType;
  amount: number;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export interface Booking {
  id: string;
  businessId: string;
  code: string;
  carId: string;
  customerId: string;
  startAt: string;
  endAt: string;
  durationDays: number;
  pricePerDay: number;
  rentalSubtotal: number;
  totalBill: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
  createdBy: string;
  checkout?: CheckoutRecord;
  checkin?: CheckinRecord;
  cancelledAt?: string;
  cancelReason?: string;
}

export interface AppData {
  businesses: Business[];
  users: User[];
  cars: Car[];
  customers: Customer[];
  bookings: Booking[];
  payments: Payment[];
}

export interface Session {
  userId: string | null;
}

export interface AppState {
  hydrated: boolean;
  session: Session;
  data: AppData;
}
