import { addDays, startOfDay } from "@/domain/date";
import { DEMO_PASSWORD } from "@/domain/constants";
import { initials } from "@/domain/format";
import { quoteBooking } from "@/domain/pricing";
import type {
  AppData,
  Booking,
  Business,
  Car,
  CheckinRecord,
  CheckoutRecord,
  Customer,
  Invite,
  Payment,
  User,
} from "@/domain/types";

export const DEMO_BUSINESS_ID = "biz-budi";
export const DEMO_OWNER_ID = "u-budi";
export const DEMO_EMPLOYEE_ID = "u-dedi";
export const DEMO_INVITE_CODE = "849201";

export const DEFAULT_BRANDS = [
  { id: "brand-toyota", name: "Toyota", models: ["Avanza", "Innova", "Calya", "Raize"] },
  { id: "brand-mitsubishi", name: "Mitsubishi", models: ["Xpander", "Xpander Cross", "Pajero Sport"] },
  { id: "brand-honda", name: "Honda", models: ["Brio", "Mobilio", "HR-V"] },
  { id: "brand-daihatsu", name: "Daihatsu", models: ["Xenia", "Terios", "Ayla"] },
  { id: "brand-suzuki", name: "Suzuki", models: ["Ertiga", "XL7"] },
];

const isoAtNoon = (date: Date): string =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0).toISOString();

const at = (base: Date, offsetDays: number, hour = 9, minute = 0): string => {
  const d = addDays(base, offsetDays);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute, 0).toISOString();
};

export function createSeedData(now: Date = new Date()): AppData {
  const today = startOfDay(now);
  const createdBusinessAt = at(today, -60, 10);
  const trialEndsAt = at(today, 9, 23, 59);
  const trialRemaining = Math.max(0, Math.round((new Date(trialEndsAt).getTime() - now.getTime()) / 86400000));

  const business: Business = {
    id: DEMO_BUSINESS_ID,
    name: "Rental Budi",
    city: "Jakarta Selatan",
    address: "Jl. Kemang Raya No. 18, Mampang Prapatan",
    postalCode: "12730",
    whatsapp: "081234567890",
    email: "halo@rentalbudi.id",
    logoInitials: "RB",
    plan: "trial",
    trialEndsAt,
    brands: DEFAULT_BRANDS,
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

  const invites: Invite[] = [
    {
      id: "inv-1",
      businessId: DEMO_BUSINESS_ID,
      name: "Fajar Nugroho",
      contact: "081211223344",
      code: DEMO_INVITE_CODE,
      role: "employee",
      status: "pending",
      createdAt: at(today, -1, 10),
      expiresAt: at(today, 6, 23, 59),
    },
  ];

  const cars: Car[] = [
    {
      id: "car-xpander",
      businessId: DEMO_BUSINESS_ID,
      brand: "Mitsubishi",
      model: "Xpander",
      year: 2023,
      color: "Putih",
      plate: "B 1455 TYZ",
      transmission: "Matic",
      fuel: "Bensin",
      seats: 7,
      pricePerDay: 425000,
      deposit: 500000,
      status: "disewa",
      photoKey: "xpander",
      photos: [],
      documents: {
        stnkExpiry: isoAtNoon(addDays(today, 320)),
        taxExpiry: isoAtNoon(addDays(today, 21)),
        insuranceExpiry: isoAtNoon(addDays(today, 130)),
      },
      location: {
        latitude: -6.2607,
        longitude: 106.8139,
        address: "Jl. Kemang Raya No. 18, Mampang Prapatan",
        updatedAt: new Date(now.getTime() - 2 * 60000).toISOString(),
        speedKph: 24,
        isOnline: true,
        signal: "kuat",
        engineOn: true,
        geofence: { name: "Area Kemang", radiusKm: 5 },
      },
      notes: "Kunci cadangan di laci meja kantor.",
      createdAt: at(today, -58, 10),
    },
    {
      id: "car-avanza",
      businessId: DEMO_BUSINESS_ID,
      brand: "Toyota",
      model: "Avanza",
      year: 2022,
      color: "Silver Metalik",
      plate: "B 2210 KJU",
      transmission: "Matic",
      fuel: "Bensin",
      seats: 7,
      pricePerDay: 350000,
      deposit: 400000,
      status: "tersedia",
      photoKey: "avanza",
      photos: [],
      documents: {
        stnkExpiry: isoAtNoon(addDays(today, 120)),
        taxExpiry: isoAtNoon(addDays(today, 12)),
        insuranceExpiry: isoAtNoon(addDays(today, 45)),
      },
      location: {
        latitude: -6.2923,
        longitude: 106.7935,
        address: "Jl. Fatmawati Raya, Cilandak",
        updatedAt: new Date(now.getTime() - 12 * 60000).toISOString(),
        speedKph: 0,
        isOnline: true,
        signal: "kuat",
        engineOn: false,
        geofence: { name: "Garasi Fatmawati", radiusKm: 3 },
      },
      createdAt: at(today, -52, 11),
    },
    {
      id: "car-brio",
      businessId: DEMO_BUSINESS_ID,
      brand: "Honda",
      model: "Brio",
      year: 2021,
      color: "Merah",
      plate: "B 8891 WQA",
      transmission: "Matic",
      fuel: "Bensin",
      seats: 5,
      pricePerDay: 275000,
      deposit: 300000,
      status: "tersedia",
      photos: [],
      documents: {
        stnkExpiry: isoAtNoon(addDays(today, 60)),
        taxExpiry: isoAtNoon(addDays(today, 110)),
        insuranceExpiry: isoAtNoon(addDays(today, 25)),
      },
      location: {
        latitude: -6.2445,
        longitude: 106.7982,
        address: "Jl. Sultan Hasanudin, Melawai, Kebayoran Baru",
        updatedAt: new Date(now.getTime() - 5 * 60000).toISOString(),
        speedKph: 0,
        isOnline: true,
        signal: "kuat",
        engineOn: false,
        geofence: { name: "Area Blok M", radiusKm: 3 },
      },
      createdAt: at(today, -40, 9),
    },
    {
      id: "car-innova",
      businessId: DEMO_BUSINESS_ID,
      brand: "Toyota",
      model: "Innova Zenix",
      year: 2023,
      color: "Hitam Metalik",
      plate: "B 1777 RFS",
      transmission: "Matic",
      fuel: "Hybrid",
      seats: 7,
      pricePerDay: 550000,
      deposit: 750000,
      status: "disewa",
      photos: [],
      documents: {
        stnkExpiry: isoAtNoon(addDays(today, 440)),
        taxExpiry: isoAtNoon(addDays(today, 180)),
        insuranceExpiry: isoAtNoon(addDays(today, 200)),
      },
      location: {
        latitude: -6.285,
        longitude: 106.81,
        address: "Jl. TB Simatupang, Cilandak Timur",
        updatedAt: new Date(now.getTime() - 1 * 60000).toISOString(),
        speedKph: 32,
        isOnline: true,
        signal: "sedang",
        engineOn: true,
        geofence: { name: "Area Jakarta Selatan", radiusKm: 12 },
      },
      notes: "Unit premium, pastikan bahan bakar penuh saat check-out.",
      createdAt: at(today, -35, 14),
    },
    {
      id: "car-xenia",
      businessId: DEMO_BUSINESS_ID,
      brand: "Daihatsu",
      model: "Xenia",
      year: 2022,
      color: "Abu-abu",
      plate: "B 1234 ABC",
      transmission: "Manual",
      fuel: "Bensin",
      seats: 7,
      pricePerDay: 320000,
      deposit: 350000,
      status: "servis",
      photos: [],
      documents: {
        stnkExpiry: isoAtNoon(addDays(today, -3)),
        taxExpiry: isoAtNoon(addDays(today, 85)),
        insuranceExpiry: isoAtNoon(addDays(today, 150)),
      },
      location: {
        latitude: -6.277,
        longitude: 106.806,
        address: "Bengkel Mitra, Jl. Ampera Raya, Cilandak Timur",
        updatedAt: new Date(now.getTime() - 180 * 60000).toISOString(),
        speedKph: 0,
        isOnline: false,
        signal: "lemah",
        engineOn: false,
        geofence: { name: "Area Ampera", radiusKm: 4 },
      },
      notes: "Servis berkala & perpanjang STNK.",
      createdAt: at(today, -30, 10),
    },
  ];

  const customers: Customer[] = [
    {
      id: "cust-reza",
      businessId: DEMO_BUSINESS_ID,
      name: "Reza Mahendra",
      phone: "081388214400",
      email: "reza.mahendra@email.id",
      address: "Jl. Bangka Raya No. 9, Mampang Prapatan, Jakarta Selatan",
      nik: "3174091203900004",
      simNumber: "1102-1903-004512",
      simExpiry: isoAtNoon(addDays(today, 410)),
      notes: "Langganan unit Xpander. Selalu tepat waktu.",
      createdAt: at(today, -80, 11),
    },
    {
      id: "cust-siti",
      businessId: DEMO_BUSINESS_ID,
      name: "Siti Rahmawati",
      phone: "081211223344",
      email: "siti.rahma@email.id",
      address: "Jl. Kemang Selatan No. 21, Jakarta Selatan",
      nik: "3174065506920002",
      simNumber: "1102-1809-002118",
      simExpiry: isoAtNoon(addDays(today, 220)),
      createdAt: at(today, -65, 9),
    },
    {
      id: "cust-andi",
      businessId: DEMO_BUSINESS_ID,
      name: "Andi Pratama",
      phone: "085612345678",
      email: "andi.pratama@email.id",
      address: "Jl. Margonda Raya No. 55, Depok",
      nik: "3276010101880009",
      simNumber: "1201-1708-003311",
      simExpiry: isoAtNoon(addDays(today, 180)),
      notes: "Minta dihubungi lewat WhatsApp.",
      createdAt: at(today, -50, 15),
    },
    {
      id: "cust-dewi",
      businessId: DEMO_BUSINESS_ID,
      name: "Dewi Lestari",
      phone: "081987654321",
      email: "dewi.lestari@email.id",
      address: "Apartemen Kalibata City Tower B, Pancoran",
      nik: "3174074112910003",
      simNumber: "1102-2001-006721",
      simExpiry: isoAtNoon(addDays(today, 90)),
      createdAt: at(today, -42, 10),
    },
    {
      id: "cust-budih",
      businessId: DEMO_BUSINESS_ID,
      name: "Budi Hartono",
      phone: "081355566677",
      email: "budi.hartono@email.id",
      address: "Jl. Lenteng Agung Raya No. 12, Jagakarsa",
      nik: "3174012307850008",
      notes: "SIM dalam proses perpanjangan.",
      createdAt: at(today, -28, 13),
    },
    {
      id: "cust-maya",
      businessId: DEMO_BUSINESS_ID,
      name: "Maya Sari",
      phone: "081277788899",
      email: "maya.sari@email.id",
      address: "Jl. Cipete Raya No. 7, Cilandak",
      nik: "3174051406940001",
      simNumber: "1102-1905-004477",
      simExpiry: isoAtNoon(addDays(today, 300)),
      createdAt: at(today, -18, 16),
    },
    {
      id: "cust-rizky",
      businessId: DEMO_BUSINESS_ID,
      name: "Rizky Firmansyah",
      phone: "082112345678",
      email: "rizky.firmansyah@email.id",
      address: "Jl. Pejaten Raya No. 33, Pasar Minggu",
      nik: "3174042803920007",
      simNumber: "1102-1803-001984",
      simExpiry: isoAtNoon(addDays(today, 140)),
      createdAt: at(today, -25, 12),
    },
    {
      id: "cust-tono",
      businessId: DEMO_BUSINESS_ID,
      name: "Tono Wijaya",
      phone: "081900011122",
      email: "tono.wijaya@email.id",
      address: "Jl. Tebet Barat Dalam No. 4, Tebet",
      nik: "3174081001790005",
      simNumber: "1102-1602-009012",
      simExpiry: isoAtNoon(addDays(today, -20)),
      notes: "Pembayaran DP pernah batal sepihak. Wajib DP penuh.",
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
    addonDelivery?: boolean;
    status: Booking["status"];
    createdAt: string;
    addonDeliveryFee?: boolean;
    initialOption: NonNullable<Booking["initialOption"]>;
    initialPaymentMethod?: Booking["initialPaymentMethod"];
    checkout?: CheckoutRecord;
    checkin?: CheckinRecord;
    cancel?: { at: string; reason: string };
    pickupLocation?: string;
    notes?: string;
  }): Booking => {
    const car = carById.get(input.carId)!;
    const quote = quoteBooking({
      pricePerDay: car.pricePerDay,
      startAt: input.startAt,
      endAt: input.endAt,
      addonDelivery: Boolean(input.addonDelivery),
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
      addonDelivery: Boolean(input.addonDelivery),
      addonFee: quote.addonFee,
      totalBill: quote.totalBill,
      status: input.status,
      pickupLocation: input.pickupLocation ?? "Kantor Rental Budi, Kemang",
      returnLocation: input.pickupLocation ?? "Kantor Rental Budi, Kemang",
      notes: input.notes,
      createdAt: input.createdAt,
      createdBy: DEMO_OWNER_ID,
      checkout: input.checkout,
      checkin: input.checkin,
      cancelledAt: input.cancel?.at,
      cancelReason: input.cancel?.reason,
      initialPaymentMethod: input.initialPaymentMethod,
      initialOption: input.initialOption,
    };
  };

  const booking1Start = at(today, -1, 9);
  const booking1End = at(today, 2, 9);
  const booking2Start = at(today, -1, 10);
  const booking2End = at(today, 1, 10);

  const bookings: Booking[] = [
    makeBooking({
      id: "bk-001",
      code: "BK-001",
      carId: "car-xpander",
      customerId: "cust-reza",
      startAt: booking1Start,
      endAt: booking1End,
      addonDelivery: true,
      status: "sedang_berjalan",
      createdAt: at(today, -3, 10),
      initialOption: "lunas",
      initialPaymentMethod: "transfer",
      notes: "Antar ke Bandara Soekarno-Hatta, konfirmasi 2 jam sebelum.",
      checkout: {
        at: at(today, -1, 9, 5),
        odometer: 42350,
        fuelPercent: 100,
        photos: ["sample://checkout-1"],
        checklist: { stnk: true, kunci: true, banSerep: true, dongkrak: true, toolkit: true },
        signedBy: "Reza Mahendra",
      },
    }),
    makeBooking({
      id: "bk-002",
      code: "BK-002",
      carId: "car-innova",
      customerId: "cust-dewi",
      startAt: booking2Start,
      endAt: booking2End,
      status: "sedang_berjalan",
      createdAt: at(today, -2, 13),
      initialOption: "dp",
      initialPaymentMethod: "transfer",
      notes: "Pakai driver? Tidak, lepas kunci.",
      checkout: {
        at: booking2Start,
        odometer: 28110,
        fuelPercent: 90,
        photos: ["sample://checkout-2"],
        checklist: { stnk: true, kunci: true, banSerep: true, dongkrak: true, toolkit: true },
        signedBy: "Dewi Lestari",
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
      initialOption: "dp",
      initialPaymentMethod: "transfer",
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
      initialOption: "lunas",
      initialPaymentMethod: "qris",
    }),
    makeBooking({
      id: "bk-005",
      code: "BK-005",
      carId: "car-avanza",
      customerId: "cust-maya",
      startAt: at(today, 4, 9),
      endAt: at(today, 6, 9),
      addonDelivery: true,
      status: "menunggu_bayar",
      createdAt: at(today, -1, 16),
      initialOption: "nanti",
      notes: "Menunggu pembayaran DP dari pelanggan.",
    }),
    makeBooking({
      id: "bk-006",
      code: "BK-006",
      carId: "car-xpander",
      customerId: "cust-budih",
      startAt: at(today, -8, 9),
      endAt: at(today, -5, 9),
      addonDelivery: true,
      status: "selesai",
      createdAt: at(today, -10, 10),
      initialOption: "dp",
      initialPaymentMethod: "transfer",
      checkout: {
        at: at(today, -8, 9),
        odometer: 41200,
        fuelPercent: 100,
        photos: ["sample://checkout-3"],
        checklist: { stnk: true, kunci: true, banSerep: true, dongkrak: true, toolkit: true },
        signedBy: "Budi Hartono",
      },
      checkin: {
        at: at(today, -5, 11),
        odometer: 42220,
        fuelPercent: 85,
        photos: ["sample://checkin-1"],
        notes: "Telat 2 jam, km lebih 120 km.",
        lateHours: 2,
        lateFee: 85000,
        extraKm: 120,
        extraKmFee: 180000,
        fuelFee: 0,
        damageFee: 0,
        totalAdditional: 265000,
        depositHeld: 500000,
        depositUsed: 265000,
        depositReturned: 235000,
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
      initialOption: "lunas",
      initialPaymentMethod: "transfer",
      checkout: {
        at: at(today, -14, 9),
        odometer: 18900,
        fuelPercent: 100,
        photos: ["sample://checkout-4"],
        checklist: { stnk: true, kunci: true, banSerep: true, dongkrak: true, toolkit: true },
        signedBy: "Rizky Firmansyah",
      },
      checkin: {
        at: at(today, -11, 9),
        odometer: 19780,
        fuelPercent: 100,
        photos: ["sample://checkin-2"],
        lateHours: 0,
        lateFee: 0,
        extraKm: 0,
        extraKmFee: 0,
        fuelFee: 0,
        damageFee: 0,
        totalAdditional: 0,
        depositHeld: 300000,
        depositUsed: 0,
        depositReturned: 300000,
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
      initialOption: "dp",
      initialPaymentMethod: "transfer",
      cancel: { at: at(today, -4, 11), reason: "Pelanggan membatalkan" },
    }),
    makeBooking({
      id: "bk-009",
      code: "BK-009",
      carId: "car-xpander",
      customerId: "cust-reza",
      startAt: at(today, 4, 9),
      endAt: at(today, 7, 9),
      addonDelivery: true,
      status: "akan_datang",
      createdAt: at(today, -1, 15),
      initialOption: "dp",
      initialPaymentMethod: "transfer",
      notes: "Perpanjangan setelah trip bandara.",
    }),
  ];

  const payments: Payment[] = [
    // BK-001: lunas + deposit
    { id: "pay-001", businessId: DEMO_BUSINESS_ID, bookingId: "bk-001", type: "dp", amount: 687500, method: "transfer", date: at(today, -3, 10), note: "DP 50%", isInitial: true },
    { id: "pay-002", businessId: DEMO_BUSINESS_ID, bookingId: "bk-001", type: "pelunasan", amount: 687500, method: "transfer", date: at(today, -3, 11), note: "Pelunasan sebelum check-out" },
    { id: "pay-003", businessId: DEMO_BUSINESS_ID, bookingId: "bk-001", type: "deposit", amount: 500000, method: "transfer", date: at(today, -1, 9) },
    // BK-002: DP + deposit
    { id: "pay-004", businessId: DEMO_BUSINESS_ID, bookingId: "bk-002", type: "dp", amount: 550000, method: "transfer", date: at(today, -2, 13), note: "DP 50%", isInitial: true },
    { id: "pay-005", businessId: DEMO_BUSINESS_ID, bookingId: "bk-002", type: "deposit", amount: 750000, method: "transfer", date: booking2Start },
    // BK-003: DP
    { id: "pay-006", businessId: DEMO_BUSINESS_ID, bookingId: "bk-003", type: "dp", amount: 350000, method: "transfer", date: at(today, -1, 14), note: "DP 50%", isInitial: true },
    // BK-004: lunas + deposit
    { id: "pay-007", businessId: DEMO_BUSINESS_ID, bookingId: "bk-004", type: "pelunasan", amount: 550000, method: "qris", date: at(today, -1, 11), note: "Lunas di muka", isInitial: true },
    { id: "pay-008", businessId: DEMO_BUSINESS_ID, bookingId: "bk-004", type: "deposit", amount: 300000, method: "qris", date: at(today, -1, 11) },
    // BK-005: belum bayar (tidak ada pembayaran)
    // BK-006: DP + pelunasan + deposit, selesai dengan biaya tambahan 265.000
    { id: "pay-009", businessId: DEMO_BUSINESS_ID, bookingId: "bk-006", type: "dp", amount: 687500, method: "transfer", date: at(today, -10, 10), note: "DP 50%", isInitial: true },
    { id: "pay-010", businessId: DEMO_BUSINESS_ID, bookingId: "bk-006", type: "pelunasan", amount: 687500, method: "transfer", date: at(today, -9, 9) },
    { id: "pay-011", businessId: DEMO_BUSINESS_ID, bookingId: "bk-006", type: "deposit", amount: 500000, method: "transfer", date: at(today, -8, 9) },
    // BK-007: lunas + deposit
    { id: "pay-012", businessId: DEMO_BUSINESS_ID, bookingId: "bk-007", type: "pelunasan", amount: 825000, method: "transfer", date: at(today, -15, 10), note: "Lunas di muka", isInitial: true },
    { id: "pay-013", businessId: DEMO_BUSINESS_ID, bookingId: "bk-007", type: "deposit", amount: 300000, method: "transfer", date: at(today, -14, 9) },
    // BK-008: DP lalu refund
    { id: "pay-014", businessId: DEMO_BUSINESS_ID, bookingId: "bk-008", type: "dp", amount: 550000, method: "transfer", date: at(today, -5, 10), note: "DP 50%", isInitial: true },
    { id: "pay-015", businessId: DEMO_BUSINESS_ID, bookingId: "bk-008", type: "refund", amount: 550000, method: "transfer", date: at(today, -4, 11), note: "Refund pembatalan" },
    // BK-009: DP + deposit
    { id: "pay-016", businessId: DEMO_BUSINESS_ID, bookingId: "bk-009", type: "dp", amount: 687500, method: "transfer", date: at(today, -1, 15), note: "DP 50%", isInitial: true },
    { id: "pay-017", businessId: DEMO_BUSINESS_ID, bookingId: "bk-009", type: "deposit", amount: 500000, method: "transfer", date: at(today, -1, 15) },
  ];

  void trialRemaining;
  void initials;

  return {
    businesses: [business],
    users,
    invites,
    cars,
    customers,
    bookings,
    payments,
  };
}
