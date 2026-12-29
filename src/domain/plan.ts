import { toDate } from "./date";
import type { Car, EffectivePlan, Invite, PlanId, User } from "./types";

export interface PlanLimits {
  effectivePlan: EffectivePlan;
  maxCars: number;
  maxUsers: number;
  liveTracking: boolean;
  fullReports: boolean;
}

export const getEffectivePlan = (
  plan: PlanId,
  trialEndsAt?: string,
  now: Date = new Date(),
): EffectivePlan => {
  if (plan === "trial") {
    if (trialEndsAt && toDate(trialEndsAt).getTime() > now.getTime()) return "trial";
    return "free";
  }
  return plan;
};

export const getPlanLimits = (
  plan: PlanId,
  trialEndsAt?: string,
  now: Date = new Date(),
): PlanLimits => {
  const effectivePlan = getEffectivePlan(plan, trialEndsAt, now);
  if (effectivePlan === "free") {
    return { effectivePlan, maxCars: 5, maxUsers: 1, liveTracking: false, fullReports: false };
  }
  return { effectivePlan, maxCars: Number.POSITIVE_INFINITY, maxUsers: 5, liveTracking: true, fullReports: true };
};

export const countActiveCars = (cars: Car[]): number =>
  cars.filter((c) => c.status !== "arsip").length;

export const countActiveUsers = (users: User[]): number =>
  users.filter((u) => u.status === "aktif").length;

export const countPendingInvites = (invites: Invite[], now: Date = new Date()): number =>
  invites.filter((i) => i.status === "pending" && toDate(i.expiresAt).getTime() > now.getTime()).length;

export const seatsUsed = (users: User[], invites: Invite[], now: Date = new Date()): number =>
  countActiveUsers(users) + countPendingInvites(invites, now);

export const trialDaysLeft = (trialEndsAt?: string, now: Date = new Date()): number => {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((toDate(trialEndsAt).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
};
