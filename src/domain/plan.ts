import type { Car, EffectivePlan, PlanId, User } from "./types";

export interface PlanLimits {
  effectivePlan: EffectivePlan;
  maxCars: number;
  maxUsers: number;
  fullReports: boolean;
}

export const getEffectivePlan = (plan: PlanId): EffectivePlan => plan;

export const getPlanLimits = (plan: PlanId): PlanLimits => {
  if (plan === "free") {
    return { effectivePlan: "free", maxCars: 5, maxUsers: 1, fullReports: false };
  }
  return {
    effectivePlan: "pro",
    maxCars: Number.POSITIVE_INFINITY,
    maxUsers: 5,
    fullReports: true,
  };
};

export const countActiveCars = (cars: Car[]): number =>
  cars.filter((c) => c.status !== "arsip").length;

export const countActiveUsers = (users: User[]): number =>
  users.filter((u) => u.status === "aktif").length;
