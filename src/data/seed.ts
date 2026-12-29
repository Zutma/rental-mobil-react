import { addDays, startOfDay } from "@/domain/date";
import { DEMO_PASSWORD } from "@/domain/constants";
import { quoteBooking } from "@/domain/pricing";
import type {
  AppData,
  Booking,
  Business,
  Car,
  CheckinRecord,
  CheckoutRecord,
  Customer,
  Payment,
  User,
} from "@/domain/types";

export const DEMO_BUSINESS_ID = "biz-budi";
export const DEMO_OWNER_ID = "u-budi";
export const DEMO_EMPLOYEE_ID = "u-dedi";

const at = (base: Date, offsetDays: number, hour = 9, minute = 0): string => {
  const d = addDays(base, offsetDays);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute, 0).toISOString();
};

export function createSeedData(now: Date = new Date()): AppData {
  const today = startOfDay(now);
  const createdBusinessAt = at(today, -60, 10);

  const business: Business = {
    id: DEMO_BUSINESS_ID,
    name: "Rental Budi",
    city: "Jakarta Selatan",
    address: "Jl. Kemang Raya No. 18, Mampang Prapatan",
    postalCode: "12730",
    whatsapp: "081234567890",
    email: "halo@rentalbudi.id",
    logoInitials: "RB",
    plan: "pro",
    createdAt: createdBusinessAt,
  };

  const users: User[] = [
    {
      id: DEMO_OWNER_ID,
      businessId: DEMO_BUSINESS_ID,
      name: "Budi Santoso",
      email: "budi@rentalbudi.id",
      phone: "081234567890",
      password: DEMO_PASSWORD,
      role: "owner",
      status: "aktif",
      createdAt: createdBusinessAt,
    },
    {
      id: DEMO_EMPLOYEE_ID,
      businessId: DEMO_BUSINESS_ID,
      name: "Dedi Kurniawan",
      email: "dedi@rentalbudi.id",
      phone: "081298765432",
      password: DEMO_PASSWORD,
      role: "employee",
      status: "aktif",
      createdAt: at(today, -45, 9, 15),
    },
    {
      id: "u-rina",
      businessId: DEMO_BUSINESS_ID,
      name: "Rina Wulandari",
      email: "rina@rentalbudi.id",
      phone: "081377788899",
      password: DEMO_PASSWORD,
      role: "employee",
      status: "aktif",
      createdAt: at(today, -21, 13, 0),
    },
  ];

  const cars: Car[] = [
    {
      id: "car-xpander",
      businessId: DEMO_BUSINESS_ID,
      brand: "Mitsubishi",
      model: "Xpander",
      plate: "B 1455 TYZ",
      pricePerDay: 425000,
      status: "disewa",
      photoKey: "xpander",
      createdAt: at(today, -58, 10),
    },
    {
      id: "car-avanza",
      businessId: DEMO_BUSINESS_ID,
      brand: "Toyota",
      model: "Avanza",
      plate: "B 2210 KJU",
      pricePerDay: 350000,
      status: "tersedia",
      photoKey: "avanza",
      createdAt: at(today, -52, 11),
    },
    {
      id: "car-brio",
      businessId: DEMO_BUSINESS_ID,
      brand: "Honda",
      model: "Brio",
      plate: "B 8891 WQA",
      pricePerDay: 275000,
      status: "tersedia",
      createdAt: at(today, -40, 9),
    },
    {
      id: "car-innova",
      businessId: DEMO_BUSINESS_ID,
      brand: "Toyota",
      model: "Innova Zenix",
      plate: "B 1777 RFS",
      pricePerDay: 550000,
      status: "disewa",
      createdAt: at(today, -35, 14),
    },
    {
      id: "car-xenia",
      businessId: DEMO_BUSINESS_ID,
      brand: "Daihatsu",
      model: "Xenia",
      plate: "B 1234 ABC",
      pricePerDay: 320000,
      status: "servis",
      createdAt: at(today, -30, 10),
    },
  ];

  const customers: Customer[] = [
    {
      id: "cust-reza",
      businessId: DEMO_BUSINESS_ID,
      name: "Reza Mahendra",
      phone: "081388214400",
      address: "Jl. Bangka Raya No. 9, Mampang Prapatan, Jakarta Selatan",
      createdAt: at(today, -80, 11),
    },
    {
      id: "cust-siti",
      businessId: DEMO_BUSINESS_ID,
      name: "Siti Rahmawati",
      phone: "081211223344",
      address: "Jl. Kemang Selatan No. 21, Jakarta Selatan",
      createdAt: at(today, -65, 9),
    },
    {
      id: "cust-andi",
      businessId: DEMO_BUSINESS_ID,
      name: "Andi Pratama",
      phone: "085612345678",
      address: "Jl. Margonda Raya No. 55, Depok",
      createdAt: at(today, -50, 15),
    },
    {
      id: "cust-dewi",
      businessId: DEMO_BUSINESS_ID,
      name: "Dewi Lestari",
      phone: "081987654321",
      address: "Apartemen Kalibata City Tower B, Pancoran",
      createdAt: at(today, -42, 10),
    },
    {
      id: "cust-budih",
      businessId: DEMO_BUSINESS_ID,
      name: "Budi Hartono",
      phone: "081355566677",
      address: "Jl. Lenteng Agung Raya No. 12, Jagakarsa",
      createdAt: at(today, -28, 13),
    },
    {
      id: "cust-maya",
      businessId: DEMO_BUSINESS_ID,
      name: "Maya Sari",
      phone: "081277788899",
      address: "Jl. Cipete Raya No. 7, Cilandak",
      createdAt: at(today, -18, 16),
    },
    {
      id: "cust-rizky",
      businessId: DEMO_BUSINESS_ID,
      name: "Rizky Firmansyah",
      phone: "082112345678",
      address: "Jl. Pejaten Raya No. 33, Pasar Minggu",
      createdAt: at(today, -25, 12),
    },
    {
      id: "cust-tono",
      businessId: DEMO_BUSINESS_ID,
      name: "Tono Wijaya",
      phone: "081900011122",
      address: "Jl. Tebet Barat Dalam No. 4, Tebet",
      isBlacklisted: true,
      createdAt: at(today, -22, 10),
    },
  ];

  const carById = new Map(cars.map((c) => [c.id, c]));
  const makeBooking = (input: {
    id: string;
    code: string;
    carId: string;
    customerId: string;
    startAt: string;
    endAt: string;
    status: Booking["status"];
    createdAt: string;
    checkout?: CheckoutRecord;
    checkin?: CheckinRecord;
    cancel?: { at: string; reason: string };
    notes?: string;
  }): Booking => {
    const car = carById.get(input.carId)!;
    const quote = quoteBooking({
      pricePerDay: car.pricePerDay,
      startAt: input.startAt,
      endAt: input.endAt,
    });
    return {
      id: input.id,
      businessId: DEMO_BUSINESS_ID,
      code: input.code,
      carId: input.carId,
      customerId: input.customerId,
      startAt: input.startAt,
      endAt: input.endAt,
      durationDays: quote.days,
      pricePerDay: quote.pricePerDay,
      rentalSubtotal: quote.rentalSubtotal,
      totalBill: quote.totalBill,
      status: input.status,
      notes: input.notes,
      createdAt: input.createdAt,
      createdBy: DEMO_OWNER_ID,
      checkout: input.checkout,
      checkin: input.checkin,
      cancelledAt: input.cancel?.at,
      cancelReason: input.cancel?.reason,
    };
  };

  const bookings: Booking[] = [
    makeBooking({
      id: "bk-001",
      code: "BK-001",
      carId: "car-xpander",
      customerId: "cust-reza",
      startAt: at(today, -1, 9),
      endAt: at(today, 2, 9),
      status: "sedang_berjalan",
      createdAt: at(today, -3, 10),
      notes: "Antar ke Bandara Soekarno-Hatta, konfirmasi 2 jam sebelum.",
      checkout: {
        at: at(today, -1, 9, 5),
        odometer: 42350,
        fuelPercent: 100,
      },
    }),
    makeBooking({
      id: "bk-002",
      code: "BK-002",
      carId: "car-innova",
      customerId: "cust-dewi",
      startAt: at(today, -1, 10),
      endAt: at(today, 1, 10),
      status: "sedang_berjalan",
      createdAt: at(today, -2, 13),
      notes: "Lepas kunci.",
      checkout: {
        at: at(today, -1, 10),
        odometer: 28110,
        fuelPercent: 90,
      },
    }),
    makeBooking({
      id: "bk-003",
      code: "BK-003",
      carId: "car-avanza",
      customerId: "cust-andi",
      startAt: at(today, 1, 9),
      endAt: at(today, 3, 9),
      status: "akan_datang",
      createdAt: at(today, -1, 14),
      notes: "Ambil sendiri di kantor.",
    }),
    makeBooking({
      id: "bk-004",
      code: "BK-004",
      carId: "car-brio",
      customerId: "cust-siti",
      startAt: at(today, 2, 10),
      endAt: at(today, 4, 10),
      status: "akan_datang",
      createdAt: at(today, -1, 11),
    }),
    makeBooking({
      id: "bk-005",
      code: "BK-005",
      carId: "car-avanza",
      customerId: "cust-maya",
      startAt: at(today, 4, 9),
      endAt: at(today, 6, 9),
      status: "akan_datang",
      createdAt: at(today, -1, 16),
      notes: "Menunggu pembayaran dari pelanggan.",
    }),
    makeBooking({
      id: "bk-006",
      code: "BK-006",
      carId: "car-xpander",
      customerId: "cust-budih",
      startAt: at(today, -8, 9),
      endAt: at(today, -5, 9),
      status: "selesai",
      createdAt: at(today, -10, 10),
      checkout: {
        at: at(today, -8, 9),
        odometer: 41200,
        fuelPercent: 100,
      },
      checkin: {
        at: at(today, -5, 11),
        odometer: 42220,
        fuelPercent: 85,
        notes: "Terlambat 2 jam, BBM kurang.",
        extraFee: 100000,
      },
    }),
    makeBooking({
      id: "bk-007",
      code: "BK-007",
      carId: "car-brio",
      customerId: "cust-rizky",
      startAt: at(today, -14, 9),
      endAt: at(today, -11, 9),
      status: "selesai",
      createdAt: at(today, -15, 10),
      checkout: {
        at: at(today, -14, 9),
        odometer: 18900,
        fuelPercent: 100,
      },
      checkin: {
        at: at(today, -11, 9),
        odometer: 19780,
        fuelPercent: 100,
        extraFee: 0,
      },
    }),
    makeBooking({
      id: "bk-008",
      code: "BK-008",
      carId: "car-innova",
      customerId: "cust-tono",
      startAt: at(today, -3, 9),
      endAt: at(today, -1, 9),
      status: "batal",
      createdAt: at(today, -5, 10),
      cancel: { at: at(today, -4, 11), reason: "Pelanggan membatalkan" },
    }),
    makeBooking({
      id: "bk-009",
      code: "BK-009",
      carId: "car-xpander",
      customerId: "cust-reza",
      startAt: at(today, 4, 9),
      endAt: at(today, 7, 9),
      status: "akan_datang",
      createdAt: at(today, -1, 15),
      notes: "Perpanjangan setelah trip bandara.",
    }),
  ];

  const payments: Payment[] = [
    { id: "pay-001", businessId: DEMO_BUSINESS_ID, bookingId: "bk-001", type: "dp", amount: 637500, method: "transfer", date: at(today, -3, 10), note: "DP 50%" },
    { id: "pay-002", businessId: DEMO_BUSINESS_ID, bookingId: "bk-001", type: "pelunasan", amount: 637500, method: "transfer", date: at(today, -3, 11), note: "Pelunasan sebelum check-out" },
    { id: "pay-003", businessId: DEMO_BUSINESS_ID, bookingId: "bk-002", type: "dp", amount: 550000, method: "transfer", date: at(today, -2, 13), note: "DP 50%" },
    { id: "pay-004", businessId: DEMO_BUSINESS_ID, bookingId: "bk-003", type: "dp", amount: 350000, method: "transfer", date: at(today, -1, 14), note: "DP 50%" },
    { id: "pay-005", businessId: DEMO_BUSINESS_ID, bookingId: "bk-004", type: "pelunasan", amount: 550000, method: "qris", date: at(today, -1, 11), note: "Lunas di muka" },
    { id: "pay-006", businessId: DEMO_BUSINESS_ID, bookingId: "bk-006", type: "dp", amount: 637500, method: "transfer", date: at(today, -10, 10), note: "DP 50%" },
    { id: "pay-007", businessId: DEMO_BUSINESS_ID, bookingId: "bk-006", type: "pelunasan", amount: 737500, method: "transfer", date: at(today, -9, 9), note: "Pelunasan + biaya tambahan" },
    { id: "pay-008", businessId: DEMO_BUSINESS_ID, bookingId: "bk-007", type: "pelunasan", amount: 825000, method: "transfer", date: at(today, -15, 10), note: "Lunas di muka" },
    { id: "pay-009", businessId: DEMO_BUSINESS_ID, bookingId: "bk-008", type: "dp", amount: 550000, method: "transfer", date: at(today, -5, 10), note: "DP 50%" },
    { id: "pay-010", businessId: DEMO_BUSINESS_ID, bookingId: "bk-008", type: "refund", amount: 550000, method: "transfer", date: at(today, -4, 11), note: "Refund pembatalan" },
    { id: "pay-011", businessId: DEMO_BUSINESS_ID, bookingId: "bk-009", type: "dp", amount: 637500, method: "transfer", date: at(today, -1, 15), note: "DP 50%" },
  ];

  return {
    businesses: [business],
    users,
    cars,
    customers,
    bookings,
    payments,
  };
}
