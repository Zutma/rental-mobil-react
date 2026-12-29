import type {
  Booking,
  Business,
  Car,
  CarStatus,
  Customer,
  Payment,
  PaymentMethod,
  PaymentType,
  PlanId,
  Role,
  User,
} from "@/domain/types";

export interface BusinessRow {
  id: string;
  name: string;
  city: string;
  address: string;
  postal_code: string | null;
  whatsapp: string;
  email: string;
  logo_uri: string | null;
  logo_initials: string;
  plan: PlanId;
  created_at: string;
}

export interface UserRow {
  id: string;
  business_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: "aktif" | "nonaktif";
  created_at: string;
}

export interface CarRow {
  id: string;
  business_id: string;
  brand: string;
  model: string;
  plate: string;
  price_per_day: number;
  status: CarStatus;
  photo_uri: string | null;
  photo_key: "xpander" | "avanza" | null;
  created_at: string;
}

export interface CustomerRow {
  id: string;
  business_id: string;
  name: string;
  phone: string;
  address: string | null;
  is_blacklisted: boolean;
  created_at: string;
}

export interface BookingRow {
  id: string;
  business_id: string;
  code: string;
  car_id: string;
  customer_id: string;
  start_at: string;
  end_at: string;
  duration_days: number;
  price_per_day: number;
  rental_subtotal: number;
  total_bill: number;
  status: Booking["status"];
  notes: string | null;
  created_at: string;
  created_by: string | null;
  checkout_at: string | null;
  checkout_odometer: number | null;
  checkout_fuel_percent: number | null;
  checkout_notes: string | null;
  checkin_at: string | null;
  checkin_odometer: number | null;
  checkin_fuel_percent: number | null;
  checkin_notes: string | null;
  checkin_extra_fee: number;
  cancelled_at: string | null;
  cancel_reason: string | null;
}

export interface PaymentRow {
  id: string;
  business_id: string;
  booking_id: string | null;
  type: PaymentType;
  amount: number;
  method: PaymentMethod;
  date: string;
  note: string | null;
}

export const mapBusiness = (row: BusinessRow): Business => ({
  id: row.id,
  name: row.name,
  city: row.city,
  address: row.address,
  postalCode: row.postal_code ?? undefined,
  whatsapp: row.whatsapp,
  email: row.email,
  logoUri: row.logo_uri ?? undefined,
  logoInitials: row.logo_initials,
  plan: row.plan,
  createdAt: row.created_at,
});

export const mapUser = (row: UserRow): User => ({
  id: row.id,
  businessId: row.business_id ?? undefined,
  name: row.name,
  email: row.email,
  phone: row.phone ?? undefined,
  role: row.role,
  status: row.status,
  createdAt: row.created_at,
});

export const mapCar = (row: CarRow): Car => ({
  id: row.id,
  businessId: row.business_id,
  brand: row.brand,
  model: row.model,
  plate: row.plate,
  pricePerDay: row.price_per_day,
  status: row.status,
  photoUri: row.photo_uri ?? undefined,
  photoKey: row.photo_key ?? undefined,
  createdAt: row.created_at,
});

export const mapCustomer = (row: CustomerRow): Customer => ({
  id: row.id,
  businessId: row.business_id,
  name: row.name,
  phone: row.phone,
  address: row.address ?? undefined,
  isBlacklisted: row.is_blacklisted,
  createdAt: row.created_at,
});

export const mapBooking = (row: BookingRow): Booking => ({
  id: row.id,
  businessId: row.business_id,
  code: row.code,
  carId: row.car_id,
  customerId: row.customer_id,
  startAt: row.start_at,
  endAt: row.end_at,
  durationDays: row.duration_days,
  pricePerDay: row.price_per_day,
  rentalSubtotal: row.rental_subtotal,
  totalBill: row.total_bill,
  status: row.status,
  notes: row.notes ?? undefined,
  createdAt: row.created_at,
  createdBy: row.created_by ?? "",
  checkout: row.checkout_at
    ? {
        at: row.checkout_at,
        odometer: row.checkout_odometer ?? undefined,
        fuelPercent: row.checkout_fuel_percent ?? undefined,
        notes: row.checkout_notes ?? undefined,
      }
    : undefined,
  checkin: row.checkin_at
    ? {
        at: row.checkin_at,
        odometer: row.checkin_odometer ?? undefined,
        fuelPercent: row.checkin_fuel_percent ?? undefined,
        notes: row.checkin_notes ?? undefined,
        extraFee: row.checkin_extra_fee,
      }
    : undefined,
  cancelledAt: row.cancelled_at ?? undefined,
  cancelReason: row.cancel_reason ?? undefined,
});

export const mapPayment = (row: PaymentRow): Payment => ({
  id: row.id,
  businessId: row.business_id,
  bookingId: row.booking_id ?? undefined,
  type: row.type,
  amount: row.amount,
  method: row.method,
  date: row.date,
  note: row.note ?? undefined,
});
