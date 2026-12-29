import { formatRupiah } from "../format";
import { buildReport, buildReportText, revenueInRange, type ReportSummary } from "../reports";
import type { Booking, Car, Payment } from "../types";

const iso = (month: number, day: number, hour = 10) =>
  new Date(2026, month, day, hour, 0, 0).toISOString();

const baseBooking: Booking = {
  id: "b1",
  businessId: "biz",
  code: "BK-001",
  carId: "c1",
  customerId: "cu1",
  startAt: iso(11, 5, 9),
  endAt: iso(11, 8, 9),
  durationDays: 3,
  pricePerDay: 400000,
  rentalSubtotal: 1200000,
  addonDelivery: false,
  addonFee: 0,
  totalBill: 1200000,
  status: "selesai",
  createdAt: iso(11, 1),
  createdBy: "u1",
};

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  ...baseBooking,
  ...overrides,
});

const checkin = (at: string, depositUsed: number) => ({
  at,
  odometer: 10000,
  fuelPercent: 90,
  photos: [],
  lateHours: 0,
  lateFee: 0,
  extraKm: 0,
  extraKmFee: 0,
  fuelFee: 0,
  damageFee: 0,
  totalAdditional: depositUsed,
  depositHeld: 500000,
  depositUsed,
  depositReturned: 500000 - depositUsed,
});

const payment = (overrides: Partial<Payment> & Pick<Payment, "id">): Payment => ({
  businessId: "biz",
  bookingId: "b1",
  type: "dp",
  amount: 100000,
  method: "transfer",
  date: iso(11, 5),
  ...overrides,
});

const car = (id: string, overrides: Partial<Car> = {}): Car => ({
  id,
  businessId: "biz",
  brand: "Mitsubishi",
  model: "Xpander",
  year: 2023,
  color: "Putih",
  plate: "B 1455 TYZ",
  transmission: "Matic",
  fuel: "Bensin",
  seats: 7,
  pricePerDay: 400000,
  deposit: 500000,
  status: "tersedia",
  documents: {},
  location: {
    latitude: -6.26,
    longitude: 106.81,
    address: "Kemang",
    updatedAt: iso(11, 1),
    speedKph: 0,
    isOnline: true,
    signal: "kuat",
    engineOn: false,
    geofence: { name: "Garasi", radiusKm: 3 },
  },
  createdAt: iso(10, 1),
  ...overrides,
});

describe("revenueInRange", () => {
  const start = new Date(2026, 11, 1, 0, 0, 0);
  const endExclusive = new Date(2027, 0, 1, 0, 0, 0);

  it("counts DP, pelunasan, and used deposit while excluding held deposit", () => {
    const payments: Payment[] = [
      payment({ id: "p1", type: "dp", amount: 500000, date: iso(11, 5) }),
      payment({ id: "p2", type: "pelunasan", amount: 500000, date: iso(11, 6) }),
      payment({ id: "p3", type: "deposit", amount: 750000, date: iso(11, 6) }),
      payment({ id: "p4", type: "dp", amount: 300000, date: iso(10, 30) }),
    ];
    const bookings: Booking[] = [
      booking({ checkin: checkin(iso(11, 8, 11), 150000) }),
      booking({ id: "b2", checkin: checkin(iso(10, 20), 999000) }),
    ];
    // 500k + 500k - 0 (deposit excluded) + 150k (used deposit in Dec) = 1.150.000
    expect(revenueInRange(payments, bookings, start, endExclusive)).toBe(1150000);
  });

  it("subtracts refunds recorded in the period", () => {
    const payments: Payment[] = [
      payment({ id: "p1", type: "dp", amount: 500000, date: iso(11, 5) }),
      payment({ id: "p2", type: "refund", amount: 200000, date: iso(11, 10) }),
    ];
    expect(revenueInRange(payments, [], start, endExclusive)).toBe(300000);
  });

  it("ignores payments outside the period boundaries", () => {
    const payments: Payment[] = [
      payment({ id: "p1", type: "dp", amount: 100000, date: start.toISOString() }),
      payment({ id: "p2", type: "dp", amount: 200000, date: endExclusive.toISOString() }),
    ];
    expect(revenueInRange(payments, [], start, endExclusive)).toBe(100000);
  });
});

describe("buildReport", () => {
  const start = new Date(2026, 11, 1, 0, 0, 0);
  const endExclusive = new Date(2027, 0, 1, 0, 0, 0);
  const cars = [
    car("c1"),
    car("c2", { brand: "Toyota", model: "Avanza", status: "disewa" }),
    car("c3", { status: "arsip" }),
  ];

  it("computes KPIs, top cars, utilization, and recent payments", () => {
    const bookings: Booking[] = [
      booking({ id: "b1", carId: "c1", checkin: checkin(iso(11, 8, 11), 100000) }),
      booking({
        id: "b2",
        carId: "c2",
        status: "akan_datang",
        startAt: iso(11, 20, 9),
        endAt: iso(11, 25, 9),
        totalBill: 1000000,
        rentalSubtotal: 1000000,
        durationDays: 5,
      }),
      booking({
        id: "b3",
        carId: "c1",
        status: "batal",
        cancelledAt: iso(11, 10),
        cancelReason: "Pelanggan membatalkan",
      }),
      booking({
        id: "b4",
        carId: "c1",
        startAt: iso(10, 20, 9),
        endAt: iso(10, 25, 9),
        checkin: checkin(iso(10, 25, 11), 50000),
        createdAt: iso(10, 18),
      }),
    ];
    const payments: Payment[] = [
      payment({ id: "p1", bookingId: "b1", type: "dp", amount: 600000, date: iso(11, 1) }),
      payment({ id: "p2", bookingId: "b1", type: "pelunasan", amount: 600000, date: iso(11, 2) }),
      payment({ id: "p3", bookingId: "b1", type: "deposit", amount: 500000, date: iso(11, 5) }),
      payment({ id: "p4", bookingId: "b2", type: "dp", amount: 300000, date: iso(11, 15) }),
      payment({ id: "p5", bookingId: "b3", type: "dp", amount: 200000, date: iso(11, 3) }),
      payment({ id: "p6", bookingId: "b3", type: "refund", amount: 200000, date: iso(11, 10) }),
      payment({ id: "p7", bookingId: "b4", type: "dp", amount: 1200000, date: iso(10, 20) }),
    ];

    const report = buildReport({
      cars,
      bookings,
      payments,
      customers: [{ id: "cu1", name: "Reza Mahendra" }],
      start,
      endExclusive,
      now: new Date(2026, 11, 20, 10),
    });

    // DP 600k + pelunasan 600k + DP 300k + DP 200k - refund 200k + depositUsed 100k.
    expect(report.revenue).toBe(1600000);
    expect(report.completedBookings).toBe(1);
    expect(report.totalBookings).toBe(2);
    // Piutang hanya dari booking non-batal: b2 sisa 700.000.
    expect(report.receivables).toBe(700000);
    // (3 hari b1 + 5 hari b2) / (2 mobil aktif × 31 hari) = 12.9% -> 13%
    expect(report.utilizationPercent).toBe(13);
    expect(report.topCars.map((c) => c.carId)).toEqual(["c1", "c2"]);
    expect(report.topCars[0]).toMatchObject({
      label: "Mitsubishi Xpander",
      plate: "B 1455 TYZ",
      bookings: 1,
      revenue: 1300000,
    });
    expect(report.topCars[1]).toMatchObject({ bookings: 1, revenue: 300000 });

    // Transaksi terbaru hanya dalam periode dan urut terbaru lebih dulu.
    expect(report.recentPayments.map((p) => p.id)).toEqual([
      "p4",
      "p6",
      "p3",
      "p5",
      "p2",
      "p1",
    ]);
    expect(report.recentPayments.some((p) => p.id === "p7")).toBe(false);
  });

  it("returns zeroed summary when there is no data", () => {
    const report = buildReport({
      cars: [],
      bookings: [],
      payments: [],
      customers: [],
      start,
      endExclusive,
    });
    expect(report).toMatchObject({
      revenue: 0,
      completedBookings: 0,
      totalBookings: 0,
      receivables: 0,
      utilizationPercent: 0,
      topCars: [],
      recentPayments: [],
    });
  });
});

describe("buildReportText", () => {
  const summary: ReportSummary = {
    revenue: 1300000,
    completedBookings: 1,
    totalBookings: 2,
    receivables: 700000,
    utilizationPercent: 13,
    topCars: [
      {
        carId: "c1",
        label: "Mitsubishi Xpander",
        plate: "B 1455 TYZ",
        bookings: 1,
        revenue: 1300000,
      },
    ],
    recentPayments: [
      payment({ id: "p1", bookingId: "b1", type: "dp", amount: 600000, date: iso(11, 5) }),
    ],
  };

  it("formats business name, period, amounts, customers, and booking codes", () => {
    const text = buildReportText(
      "Desember 2026",
      summary,
      formatRupiah,
      [{ id: "cu1", name: "Reza Mahendra" }],
      [{ id: "b1", code: "BK-001", customerId: "cu1" }],
      "Rental Budi",
    );
    expect(text).toContain("Laporan Rental Budi — Desember 2026");
    expect(text).toContain("Pendapatan: Rp1.300.000");
    expect(text).toContain("Booking selesai: 1 dari 2 booking");
    expect(text).toContain("Piutang: Rp700.000");
    expect(text).toContain("Utilisasi armada: 13%");
    expect(text).toContain("1. Mitsubishi Xpander (B 1455 TYZ) — 1 booking · Rp1.300.000");
    expect(text).toContain("DP Rp600.000 · Transfer · BK-001 · Reza Mahendra");
    expect(text).toContain("5 Des 2026");
  });

  it("uses readable empty states and a default business name", () => {
    const text = buildReportText(
      "November 2026",
      {
        revenue: 0,
        completedBookings: 0,
        totalBookings: 0,
        receivables: 0,
        utilizationPercent: 0,
        topCars: [],
        recentPayments: [],
      },
      formatRupiah,
      [],
    );
    expect(text).toContain("Laporan RentalKu — November 2026");
    expect(text).toContain("Belum ada data booking pada periode ini.");
    expect(text).toContain("Belum ada transaksi pada periode ini.");
  });
});
