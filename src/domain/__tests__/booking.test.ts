import { bookingTotals, paymentStatusFor } from "../booking";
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
  totalBill: 1275000,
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
  it("derives payment status from payments", () => {
    const b = booking();
    expect(paymentStatusFor(b, [])).toBe("belum_bayar");
    expect(paymentStatusFor(b, [payment({ amount: 500000 })])).toBe("dp");
    expect(
      paymentStatusFor(b, [
        payment({ id: "p1", amount: 500000 }),
        payment({ id: "p2", type: "pelunasan", amount: 775000 }),
      ]),
    ).toBe("lunas");
  });

  it("marks cancelled paid booking as refund", () => {
    const b = booking({ status: "batal" });
    const payments = [
      payment({ type: "dp", amount: 500000 }),
      payment({ id: "p2", type: "refund", amount: 500000 }),
    ];
    expect(paymentStatusFor(b, payments)).toBe("refund");
    const totals = bookingTotals(b, payments);
    expect(totals.billPaid).toBe(0);
    expect(totals.remaining).toBe(0);
  });

  it("adds manual check-in fee to the bill", () => {
    const b = booking({
      status: "selesai",
      checkin: {
        at: new Date(2026, 11, 15, 10, 0).toISOString(),
        odometer: 11000,
        fuelPercent: 80,
        extraFee: 40000,
      },
    });
    const payments = [
      payment({ type: "dp", amount: 500000 }),
      payment({ id: "p2", type: "pelunasan", amount: 815000 }),
    ];
    const totals = bookingTotals(b, payments);
    expect(totals.billDue).toBe(1315000);
    expect(totals.billPaid).toBe(1315000);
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
    plate: "B 1455 TYZ",
    pricePerDay: 425000,
    status: "tersedia",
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
