import type { Role } from "./types";

export const isOwner = (role?: Role | null): boolean => role === "owner";

export const canManageFleet = (role?: Role | null): boolean => isOwner(role);
export const canViewReports = (role?: Role | null): boolean => isOwner(role);
export const canManageTeam = (role?: Role | null): boolean => isOwner(role);
export const canManageBusiness = (role?: Role | null): boolean => isOwner(role);
export const canManageCustomers = (_role?: Role | null): boolean => true;
export const canBlacklistCustomer = (role?: Role | null): boolean => isOwner(role);
export const canRecordPayments = (_role?: Role | null): boolean => true;
export const canManageBookings = (_role?: Role | null): boolean => true;
