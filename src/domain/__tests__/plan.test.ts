import {
  countActiveCars,
  countActiveUsers,
  countPendingInvites,
  getEffectivePlan,
  getPlanLimits,
} from "../plan";
import { revenueInRange } from "../reports";
import type { Booking, Business, Car, Invite, Payment, User } from "../types";

const now = new Date(2026, 11, 20, 10, 0);

describe("plan rules", () => {
  it("resolves trial expiry to free", () => {
    expect(getEffectivePlan("trial", new Date(2027, 0, 1).toISOString(), now)).toBe("trial");
    expect(getEffectivePlan("trial", new Date(2026, 11, 1).toISOString(), now)).toBe("free");
    expect(getEffectivePlan("pro", undefined, now)).toBe("pro");
    expect(getEffectivePlan("free", undefined, now)).toBe("free");
  });

  it("enforces free and pro limits", () => {
    const free = getPlanLimits("free");
    expect(free.maxCars).toBe(5);
    expect(free.maxUsers).toBe(1);
    expect(free.liveTracking).toBe(false);
    const pro = getPlanLimits("pro");
    expect(pro.maxCars).toBe(Infinity);
    expect(pro.maxUsers).toBe(5);
    expect(pro.liveTracking).toBe(true);
  });

  it("counts active cars (excluding archived) and users", () => {
    const cars = ["tersedia", "disewa", "servis", "arsip", "tersedia"].map((status, i) => ({
      id: `c${i}`,
      businessId: "biz",
      status,
    })) as Car[];
    expect(countActiveCars(cars)).toBe(4);
    const users = [
      { id: "u1", role: "owner", status: "aktif" },
      { id: "u2", role: "employee", status: "aktif" },
      { id: "u3", role: "employee", status: "nonaktif" },
    ] as User[];
    expect(countActiveUsers(users)).toBe(2);
    const invites = [
      { id: "i1", status: "pending", expiresAt: new Date(2027, 0, 1).toISOString() },
      { id: "i2", status: "accepted", expiresAt: new Date(2027, 0, 1).toISOString() },
      { id: "i3", status: "pending", expiresAt: new Date(2026, 10, 1).toISOString() },
    ] as Invite[];
    expect(countPendingInvites(invites, now)).toBe(1);
  });
});

describe("revenue", () => {
  const start = new Date(2026, 11, 1, 0, 0);
  const end = new Date(2027, 0, 1, 0, 0);
  const p = (overrides: Partial<Payment>): Payment => ({
    id: "p",
    businessId: "biz",
    type: "dp",
    amount: 100000,
    method: "transfer",
    date: new Date(2026, 11, 10).toISOString(),
    ...overrides,
  });
  const b = (overrides: Partial<Booking> = {}): Booking => ({
    id: "b1",
    businessId: "biz",
    code: "BK-1",
    carId: "c1",
    customerId: "cu1",
    startAt: new Date(2026, 11, 10).toISOString(),
    endAt: new Date(2026, 11, 13).toISOString(),
    durationDays: 3,
    pricePerDay: 300000,
    rentalSubtotal: 900000,
    addonDelivery: false,
    addonFee: 0,
    totalBill: 900000,
    status: "selesai",
    createdAt: new Date(2026, 11, 9).toISOString(),
    createdBy: "u1",
    ...overrides,
  });

  it("counts DP + pelunasan + used deposit minus refund, excluding unused deposit", () => {
    const payments = [
      p({ id: "p1", type: "dp", amount: 500000 }),
      p({ id: "p2", type: "pelunasan", amount: 400000 }),
      p({ id: "p3", type: "deposit", amount: 500000 }),
      p({ id: "p4", type: "refund", amount: 100000 }),
    ];
    const bookings = [
      b({
        checkin: {
          at: new Date(2026, 11, 14).toISOString(),
          odometer: 10000,
          fuelPercent: 100,
          photos: [],
          lateHours: 1,
          lateFee: 50000,
          extraKm: 0,
          extraKmFee: 0,
          fuelFee: 0,
          damageFee: 0,
          totalAdditional: 50000,
          depositHeld: 500000,
          depositUsed: 50000,
          depositReturned: 450000,
        },
      }),
    ];
    expect(revenueInRange(payments, bookings, start, end)).toBe(500000 + 400000 - 100000 + 50000);
  });

  it("ignores payments outside the period", () => {
    const payments = [
      p({ id: "p1", amount: 500000, date: new Date(2027, 0, 2).toISOString() }),
    ];
    expect(revenueInRange(payments, [], start, end)).toBe(0);
  });
});
