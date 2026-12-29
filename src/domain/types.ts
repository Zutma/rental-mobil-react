export type Role = "owner" | "employee";
export type PlanId = "free" | "trial" | "pro";
export type EffectivePlan = "free" | "trial" | "pro";

export type CarStatus = "tersedia" | "disewa" | "servis" | "arsip";
export type BookingStatus =
  | "menunggu_bayar"
  | "akan_datang"
  | "sedang_berjalan"
  | "selesai"
  | "batal";
export type PaymentStatus = "belum_bayar" | "dp" | "lunas" | "refund";
export type PaymentType = "dp" | "pelunasan" | "deposit" | "refund";
export type PaymentMethod = "transfer" | "tunai" | "qris";
export type PaymentOption = "lunas" | "dp" | "nanti";

export interface BrandModel {
  id: string;
  name: string;
  models: string[];
}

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
  trialEndsAt?: string;
  planRenewsAt?: string;
  brands: BrandModel[];
  createdAt: string;
}

export interface User {
  id: string;
  businessId?: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
  status: "aktif" | "nonaktif";
  createdAt: string;
}

export interface Invite {
  id: string;
  businessId: string;
  name?: string;
  contact: string;
  code: string;
  role: "employee";
  status: "pending" | "accepted" | "revoked";
  createdAt: string;
  expiresAt: string;
  acceptedBy?: string;
}

export interface CarLocation {
  latitude: number;
  longitude: number;
  address: string;
  updatedAt: string;
  speedKph: number;
  isOnline: boolean;
  signal: "kuat" | "sedang" | "lemah";
  engineOn: boolean;
  geofence: { name: string; radiusKm: number };
}

export interface CarDocuments {
  stnkExpiry?: string;
  taxExpiry?: string;
  insuranceExpiry?: string;
}

export interface Car {
  id: string;
  businessId: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  plate: string;
  transmission: "Matic" | "Manual";
  fuel: "Bensin" | "Diesel" | "Listrik" | "Hybrid";
  seats: number;
  pricePerDay: number;
  deposit: number;
  status: CarStatus;
  photoUri?: string;
  photos?: string[];
  photoKey?: "xpander" | "avanza";
  documents: CarDocuments;
  location: CarLocation;
  notes?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  nik?: string;
  simNumber?: string;
  simExpiry?: string;
  notes?: string;
  isBlacklisted?: boolean;
  createdAt: string;
}

export interface CheckoutRecord {
  at: string;
  odometer: number;
  fuelPercent: number;
  photos: string[];
  checklist: {
    stnk: boolean;
    kunci: boolean;
    banSerep: boolean;
    dongkrak: boolean;
    toolkit: boolean;
  };
  signedBy: string;
  notes?: string;
}

export interface CheckinRecord {
  at: string;
  odometer: number;
  fuelPercent: number;
  photos: string[];
  notes?: string;
  lateHours: number;
  lateFee: number;
  extraKm: number;
  extraKmFee: number;
  fuelFee: number;
  damageFee: number;
  totalAdditional: number;
  depositHeld: number;
  depositUsed: number;
  depositReturned: number;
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
  proofUri?: string;
  isInitial?: boolean;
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
  addonDelivery: boolean;
  addonFee: number;
  totalBill: number;
  status: BookingStatus;
  pickupLocation?: string;
  returnLocation?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
  checkout?: CheckoutRecord;
  checkin?: CheckinRecord;
  cancelledAt?: string;
  cancelReason?: string;
  initialPaymentMethod?: PaymentMethod;
  initialOption?: PaymentOption;
}

export interface AppData {
  businesses: Business[];
  users: User[];
  invites: Invite[];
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
  onboardingSeen: boolean;
  session: Session;
  data: AppData;
}

export interface TrackingPosition {
  plate: string;
  latitude: number;
  longitude: number;
  speedKph: number;
  updatedAt: string;
  online: boolean;
}
