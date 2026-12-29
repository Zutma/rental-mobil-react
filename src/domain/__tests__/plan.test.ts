import {
  countActiveCars,
  countActiveUsers,
  getEffectivePlan,
  getPlanLimits,
} from "../plan";
import { revenueInRange } from "../reports";
import type { Car, Payment, User } from "../types";

describe("plan rules", () => {
  it("keeps only free and pro plans", () => {
    expect(getEffectivePlan("free")).toBe("free");
    expect(getEffectivePlan("pro")).toBe("pro");
  });

  it("enforces free and pro limits", () => {
    const free = getPlanLimits("free");
    expect(free.maxCars).toBe(5);
    expect(free.maxUsers).toBe(1);
    expect(free.fullReports).toBe(false);
    const pro = getPlanLimits("pro");
    expect(pro.maxCars).toBe(Infinity);
    expect(pro.maxUsers).toBe(5);
    expect(pro.fullReports).toBe(true);
  });

  it("counts active cars (excluding archived) and active users", () => {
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

  it("counts DP + pelunasan minus refund", () => {
    const payments = [
      p({ id: "p1", type: "dp", amount: 500000 }),
      p({ id: "p2", type: "pelunasan", amount: 400000 }),
      p({ id: "p3", type: "refund", amount: 100000 }),
    ];
    expect(revenueInRange(payments, start, end)).toBe(800000);
  });

  it("ignores payments outside the period", () => {
    const payments = [
      p({ id: "p1", amount: 500000, date: new Date(2027, 0, 2).toISOString() }),
    ];
    expect(revenueInRange(payments, start, end)).toBe(0);
  });
});
