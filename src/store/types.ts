import type {
  CarDocuments,
  CarStatus,
  PaymentMethod,
  PaymentOption,
  PaymentType,
} from "@/domain/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface AcceptInviteInput {
  code: string;
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface SetupBusinessInput {
  name: string;
  address: string;
  city: string;
  postalCode?: string;
  whatsapp: string;
  email: string;
  logoUri?: string;
}

export interface CarInput {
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
  status?: CarStatus;
  photos: string[];
  photoKey?: "xpander" | "avanza";
  documents: CarDocuments;
  address: string;
  latitude: number;
  longitude: number;
  notes?: string;
}

export interface CustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  nik?: string;
  simNumber?: string;
  simExpiry?: string;
  notes?: string;
}

export interface CreateBookingInput {
  carId: string;
  customerId: string;
  startAt: string;
  endAt: string;
  addonDelivery: boolean;
  pickupLocation?: string;
  notes?: string;
  initialOption: PaymentOption;
  paymentMethod?: PaymentMethod;
  depositPaid?: boolean;
}

export interface CheckoutInput {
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

export interface CheckinInput {
  odometer: number;
  fuelPercent: number;
  photos: string[];
  actualReturnAt?: string;
  fuelFee: number;
  damageFee: number;
  notes?: string;
}

export interface PaymentInput {
  bookingId: string;
  type: Exclude<PaymentType, "refund">;
  amount: number;
  method: PaymentMethod;
  date?: string;
  note?: string;
}
