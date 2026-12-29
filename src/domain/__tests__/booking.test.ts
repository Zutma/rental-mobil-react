import { bookingTotals, initialBookingStatus, paymentStatusFor } from "../booking";
import { isCarAvailable, rangesOverlap } from "../availability";
import type { Booking, Car, Payment } from "../types";

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: "b1",
  businessId: "biz",
  code: "BK-001",
  carId: "c1",
  customerId: "cu1",
  startAt: new Date(2026, 11, 12, 9, 0).toISOString(),
  endAt: new Date(2026, 11, 15, 9, 0).toISOString(),
  durationDays: 3,
  pricePerDay: 425000,
  rentalSubtotal: 1275000,
  addonDelivery: true,
  addonFee: 100000,
  totalBill: 1375000,
  status: "akan_datang",
  createdAt: new Date(2026, 11, 10, 9, 0).toISOString(),
  createdBy: "u1",
  ...overrides,
});

const payment = (overrides: Partial<Payment>): Payment => ({
  id: "p",
  businessId: "biz",
  bookingId: "b1",
  type: "dp",
  amount: 100000,
  method: "transfer",
  date: new Date(2026, 11, 10, 9, 0).toISOString(),
  ...overrides,
});

describe("booking rules", () => {
  it("maps initial payment option to initial booking status", () => {
    expect(initialBookingStatus("nanti")).toBe("menunggu_bayar");
    expect(initialBookingStatus("dp")).toBe("akan_datang");
    expect(initialBookingStatus("lunas")).toBe("akan_datang");
  });

  it("derives payment status from payments", () => {
    const b = booking();
    expect(paymentStatusFor(b, [])).toBe("belum_bayar");
    expect(paymentStatusFor(b, [payment({ amount: 500000 })])).toBe("dp");
    expect(
      paymentStatusFor(b, [
        payment({ id: "p1", amount: 500000 }),
        payment({ id: "p2", type: "pelunasan", amount: 875000 }),
      ]),
    ).toBe("lunas");
  });

  it("excludes deposit from bill payment status", () => {
    const b = booking();
    const payments = [payment({ type: "deposit", amount: 1000000 })];
    expect(paymentStatusFor(b, payments)).toBe("belum_bayar");
    expect(bookingTotals(b, payments).depositPaid).toBe(1000000);
  });

  it("marks cancelled paid booking as refund", () => {
    const b = booking({ status: "batal" });
    const payments = [
      payment({ type: "dp", amount: 500000 }),
      payment({ id: "p2", type: "refund", amount: 500000 }),
    ];
    expect(paymentStatusFor(b, payments)).toBe("refund");
  });

  it("applies deposit used at check-in to the bill", () => {
    const b = booking({
      status: "selesai",
      checkin: {
        at: new Date(2026, 11, 15, 10, 0).toISOString(),
        odometer: 11000,
        fuelPercent: 80,
        photos: [],
        lateHours: 1,
        lateFee: 40000,
        extraKm: 0,
        extraKmFee: 0,
        fuelFee: 0,
        damageFee: 0,
        totalAdditional: 40000,
        depositHeld: 500000,
        depositUsed: 40000,
        depositReturned: 460000,
      },
    });
    const payments = [
      payment({ type: "dp", amount: 500000 }),
      payment({ id: "p2", type: "pelunasan", amount: 875000 }),
      payment({ id: "p3", type: "deposit", amount: 500000 }),
    ];
    const totals = bookingTotals(b, payments);
    expect(totals.billPaid).toBe(1415000);
    expect(totals.billDue).toBe(1415000);
    expect(totals.remaining).toBe(0);
    expect(paymentStatusFor(b, payments)).toBe("lunas");
  });
});

describe("car availability", () => {
  const car: Car = {
    id: "c1",
    businessId: "biz",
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
    status: "tersedia",
    documents: {},
    location: {
      latitude: -6.26,
      longitude: 106.81,
      address: "Kemang",
      updatedAt: new Date().toISOString(),
      speedKph: 0,
      isOnline: true,
      signal: "kuat",
      engineOn: false,
      geofence: { name: "Garasi", radiusKm: 3 },
    },
    createdAt: new Date().toISOString(),
  };
  const start = new Date(2026, 11, 12, 9, 0);
  const end = new Date(2026, 11, 15, 9, 0);

  it("detects overlapping ranges except touching boundaries", () => {
    expect(rangesOverlap(start, end, new Date(2026, 11, 14, 9, 0), new Date(2026, 11, 17, 9, 0))).toBe(true);
    expect(rangesOverlap(start, end, end, new Date(2026, 11, 17, 9, 0))).toBe(false);
  });

  it("blocks cars being serviced or archived", () => {
    expect(isCarAvailable(car, [], start, end)).toBe(true);
    expect(isCarAvailable({ ...car, status: "servis" }, [], start, end)).toBe(false);
    expect(isCarAvailable({ ...car, status: "arsip" }, [], start, end)).toBe(false);
  });

  it("blocks overlapping active bookings but ignores cancelled ones", () => {
    const overlapping = booking({ carId: "c1", status: "akan_datang" });
    expect(isCarAvailable(car, [overlapping], start, end)).toBe(false);
    expect(isCarAvailable(car, [{ ...overlapping, status: "batal" }], start, end)).toBe(true);
  });
});
