import type { CarStatus, PaymentMethod } from "@/domain/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export interface CarInput {
  brand: string;
  model: string;
  plate: string;
  pricePerDay: number;
  status?: CarStatus;
  photoUri?: string;
  photoKey?: "xpander" | "avanza";
}

export interface CustomerInput {
  name: string;
  phone: string;
  address?: string;
}

export interface CreateBookingInput {
  carId: string;
  customerId: string;
  startAt: string;
  endAt: string;
  notes?: string;
}

export interface CheckoutInput {
  odometer?: number;
  fuelPercent?: number;
  notes?: string;
}

export interface CheckinInput {
  odometer?: number;
  fuelPercent?: number;
  notes?: string;
  extraFee: number;
}

export interface PaymentInput {
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  date?: string;
  note?: string;
}

export interface EmployeeInput {
  name: string;
  email: string;
  password: string;
}
