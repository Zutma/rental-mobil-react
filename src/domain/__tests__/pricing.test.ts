import {
  billableDays,
  calculateCheckinFees,
  initialPaymentAmount,
  quoteBooking,
} from "../pricing";

describe("pricing", () => {
  it("counts rental days from start to end", () => {
    const start = new Date(2026, 11, 12, 9, 0);
    const end = new Date(2026, 11, 15, 9, 0);
    expect(billableDays(start, end)).toBe(3);
    expect(billableDays(end, start)).toBe(1);
  });

  it("quotes rental + delivery addon", () => {
    const q = quoteBooking({
      pricePerDay: 425000,
      startAt: new Date(2026, 11, 12, 9, 0),
      endAt: new Date(2026, 11, 15, 9, 0),
      addonDelivery: true,
    });
    expect(q.days).toBe(3);
    expect(q.rentalSubtotal).toBe(1275000);
    expect(q.addonFee).toBe(100000);
    expect(q.totalBill).toBe(1375000);
  });

  it("calculates initial payment options", () => {
    expect(initialPaymentAmount("lunas", 1375000)).toBe(1375000);
    expect(initialPaymentAmount("dp", 1375000)).toBe(687500);
    expect(initialPaymentAmount("nanti", 1375000)).toBe(0);
  });

  it("calculates late fee, extra km, deposit usage and return", () => {
    const fees = calculateCheckinFees({
      pricePerDay: 350000,
      durationDays: 3,
      startOdometer: 10000,
      endOdometer: 11000,
      scheduledEndAt: new Date(2026, 11, 15, 9, 0),
      actualReturnAt: new Date(2026, 11, 15, 14, 0),
      fuelFee: 50000,
      damageFee: 0,
      depositHeld: 500000,
    });
    expect(fees.lateHours).toBe(5);
    expect(fees.lateFee).toBe(175000);
    expect(fees.extraKm).toBe(100);
    expect(fees.extraKmFee).toBe(150000);
    expect(fees.totalAdditional).toBe(375000);
    expect(fees.depositUsed).toBe(375000);
    expect(fees.depositReturned).toBe(125000);
  });

  it("caps late fee at one daily rate", () => {
    const fees = calculateCheckinFees({
      pricePerDay: 350000,
      durationDays: 3,
      startOdometer: 10000,
      endOdometer: 10500,
      scheduledEndAt: new Date(2026, 11, 15, 9, 0),
      actualReturnAt: new Date(2026, 11, 16, 15, 0),
      fuelFee: 0,
      damageFee: 0,
      depositHeld: 0,
    });
    expect(fees.lateFee).toBe(350000);
    expect(fees.extraKm).toBe(0);
    expect(fees.depositReturned).toBe(0);
  });
});
