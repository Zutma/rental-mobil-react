import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";

import { DEMO_PASSWORD, INVITE_VALID_DAYS, TRIAL_DAYS } from "@/domain/constants";
import { addDays, isBefore } from "@/domain/date";
import { bookingTotals, initialBookingStatus, paymentStatusFor } from "@/domain/booking";
import { isCarAvailable } from "@/domain/availability";
import { normalizePhone } from "@/domain/format";
import {
  countActiveCars,
  countActiveUsers,
  countPendingInvites,
  getEffectivePlan,
  getPlanLimits,
  type PlanLimits,
} from "@/domain/plan";
import { calculateCheckinFees, initialPaymentAmount, quoteBooking } from "@/domain/pricing";
import type {
  AppState,
  Booking,
  BrandModel,
  Business,
  Car,
  Customer,
  EffectivePlan,
  Invite,
  Payment,
  PlanId,
  Role,
  User,
} from "@/domain/types";

import { createSeedData, DEFAULT_BRANDS, DEMO_EMPLOYEE_ID, DEMO_INVITE_CODE, DEMO_OWNER_ID } from "@/data/seed";
import { emptyData, loadState, saveState } from "@/data/storage";

import type {
  AcceptInviteInput,
  ActionResult,
  CarInput,
  CheckinInput,
  CheckoutInput,
  CreateBookingInput,
  CustomerInput,
  PaymentInput,
  RegisterInput,
  SetupBusinessInput,
} from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const findByEmail = (users: User[], email: string) =>
  users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

export interface InviteResult extends ActionResult {
  code?: string;
}

export interface AppContextValue {
  state: AppState;
  currentUser: User | null;
  business: Business | null;
  role: Role | null;
  isOwner: boolean;
  effectivePlan: EffectivePlan;
  limits: PlanLimits;
  businessUsers: User[];
  businessInvites: Invite[];
  businessCars: Car[];
  businessCustomers: Customer[];
  businessBookings: Booking[];
  businessPayments: Payment[];
  // auth
  completeOnboarding: () => void;
  login: (identifier: string, password: string) => ActionResult;
  quickLogin: (role: Role) => ActionResult;
  register: (input: RegisterInput) => ActionResult;
  resetPassword: (email: string, newPassword: string) => ActionResult;
  acceptInvite: (input: AcceptInviteInput) => ActionResult;
  logout: () => void;
  // setup & plan
  setupBusiness: (input: SetupBusinessInput, plan: "trial" | "free") => ActionResult;
  setPlan: (plan: "trial" | "pro") => ActionResult;
  resetDemo: (mode: "free" | "trial" | "pro") => void;
  // profile & business
  updateProfile: (input: { name: string; email: string; phone: string }) => ActionResult;
  changePassword: (currentPassword: string, newPassword: string) => ActionResult;
  updateBusiness: (
    patch: Partial<
      Pick<
        Business,
        "name" | "city" | "address" | "postalCode" | "whatsapp" | "email" | "logoUri" | "logoInitials"
      >
    >,
  ) => ActionResult;
  updateBrands: (brands: BrandModel[]) => ActionResult;
  // fleet
  saveCar: (input: CarInput, id?: string) => ActionResult;
  archiveCar: (id: string) => ActionResult;
  restoreCar: (id: string) => ActionResult;
  setCarStatus: (id: string, status: "tersedia" | "servis") => ActionResult;
  // customers
  saveCustomer: (input: CustomerInput, id?: string) => ActionResult;
  toggleBlacklist: (id: string) => ActionResult;
  // bookings
  createBooking: (input: CreateBookingInput) => ActionResult;
  addPayment: (input: PaymentInput) => ActionResult;
  cancelBooking: (id: string, reason: string) => ActionResult;
  checkoutBooking: (id: string, input: CheckoutInput) => ActionResult;
  checkinBooking: (id: string, input: CheckinInput) => ActionResult;
  // team
  inviteEmployee: (input: { name: string; contact: string }) => InviteResult;
  revokeInvite: (id: string) => ActionResult;
  setUserStatus: (id: string, status: "aktif" | "nonaktif") => ActionResult;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AppState>(() => ({
    hydrated: false,
    onboardingSeen: false,
    session: { userId: null },
    data: emptyData(),
  }));
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    let active = true;
    loadState().then((loaded) => {
      if (!active) return;
      stateRef.current = loaded;
      setState(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    void saveState(state);
  }, [state]);

  const currentUser = useMemo(
    () => state.data.users.find((u) => u.id === state.session.userId) ?? null,
    [state.data.users, state.session.userId],
  );
  const business = useMemo(
    () =>
      currentUser?.businessId
        ? state.data.businesses.find((b) => b.id === currentUser.businessId) ?? null
        : null,
    [currentUser, state.data.businesses],
  );
  const today = new Date();
  const effectivePlan: EffectivePlan = getEffectivePlan(
    business?.plan ?? "free",
    business?.trialEndsAt,
    today,
  );
  const limits = getPlanLimits(business?.plan ?? "free", business?.trialEndsAt, today);

  const businessUsers = useMemo(
    () => (business ? state.data.users.filter((u) => u.businessId === business.id) : []),
    [business, state.data.users],
  );
  const businessInvites = useMemo(
    () => (business ? state.data.invites.filter((i) => i.businessId === business.id) : []),
    [business, state.data.invites],
  );
  const businessCars = useMemo(
    () => (business ? state.data.cars.filter((c) => c.businessId === business.id) : []),
    [business, state.data.cars],
  );
  const businessCustomers = useMemo(
    () => (business ? state.data.customers.filter((c) => c.businessId === business.id) : []),
    [business, state.data.customers],
  );
  const businessBookings = useMemo(
    () => (business ? state.data.bookings.filter((b) => b.businessId === business.id) : []),
    [business, state.data.bookings],
  );
  const businessPayments = useMemo(
    () => (business ? state.data.payments.filter((p) => p.businessId === business.id) : []),
    [business, state.data.payments],
  );

  // ---------- Auth ----------
  const completeOnboarding = () => {
    const prev = stateRef.current;
    commit({ ...prev, onboardingSeen: true });
  };

  const login = (identifier: string, password: string): ActionResult => {
    const prev = stateRef.current;
    const id = identifier.trim().toLowerCase();
    const phone = normalizePhone(identifier);
    const user = prev.data.users.find(
      (u) =>
        u.email.toLowerCase() === id ||
        (phone.length >= 8 && normalizePhone(u.phone) === phone),
    );
    if (!user) return { ok: false, error: "Email atau nomor HP belum terdaftar." };
    if (user.password !== password) return { ok: false, error: "Kata sandi tidak sesuai." };
    if (user.status !== "aktif") {
      return { ok: false, error: "Akun Anda dinonaktifkan. Hubungi pemilik bisnis." };
    }
    commit({ ...prev, session: { userId: user.id } });
    return { ok: true, id: user.id };
  };

  const quickLogin = (role: Role): ActionResult => {
    const email = role === "owner" ? "budi@rentalbudi.id" : "dedi@rentalbudi.id";
    return login(email, DEMO_PASSWORD);
  };

  const register = (input: RegisterInput): ActionResult => {
    const prev = stateRef.current;
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const phone = normalizePhone(input.phone);
    if (name.length < 2) return { ok: false, error: "Nama minimal 2 karakter." };
    if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
    if (phone.length < 9) return { ok: false, error: "Nomor WhatsApp minimal 9 digit." };
    if (input.password.length < 6) return { ok: false, error: "Kata sandi minimal 6 karakter." };
    if (findByEmail(prev.data.users, email)) {
      return { ok: false, error: "Email sudah terdaftar. Silakan masuk." };
    }
    if (prev.data.users.some((u) => normalizePhone(u.phone) === phone)) {
      return { ok: false, error: "Nomor WhatsApp sudah terdaftar." };
    }
    const user: User = {
      id: uid("u"),
      name,
      email,
      phone,
      password: input.password,
      role: "owner",
      status: "aktif",
      createdAt: new Date().toISOString(),
    };
    commit({
      ...prev,
      session: { userId: user.id },
      data: { ...prev.data, users: [...prev.data.users, user] },
    });
    return { ok: true, id: user.id };
  };

  const resetPassword = (email: string, newPassword: string): ActionResult => {
    const prev = stateRef.current;
    if (newPassword.length < 6) return { ok: false, error: "Kata sandi baru minimal 6 karakter." };
    const user = findByEmail(prev.data.users, email);
    if (!user) return { ok: false, error: "Email belum terdaftar di RentalKu." };
    commit({
      ...prev,
      data: {
        ...prev.data,
        users: prev.data.users.map((u) =>
          u.id === user.id ? { ...u, password: newPassword } : u,
        ),
      },
    });
    return { ok: true };
  };

  const acceptInvite = (input: AcceptInviteInput): ActionResult => {
    const prev = stateRef.current;
    const code = input.code.trim();
    const invite = prev.data.invites.find(
      (i) => i.code === code && i.status === "pending",
    );
    if (!invite || !isBefore(new Date(), invite.expiresAt)) {
      return { ok: false, error: "Kode undangan tidak valid atau sudah kedaluwarsa." };
    }
    const biz = prev.data.businesses.find((b) => b.id === invite.businessId);
    if (!biz) return { ok: false, error: "Bisnis pengundang tidak ditemukan." };

    const email = input.email.trim().toLowerCase();
    const phone = normalizePhone(input.phone);
    const existing = findByEmail(prev.data.users, email);
    const bizUsers = prev.data.users.filter((u) => u.businessId === biz.id);
    const bizLimits = getPlanLimits(biz.plan, biz.trialEndsAt, new Date());

    if (existing) {
      if (existing.businessId) {
        return { ok: false, error: "Akun ini sudah tergabung di bisnis lain." };
      }
      if (existing.password !== input.password) {
        return { ok: false, error: "Email sudah terdaftar. Masukkan kata sandi akun Anda." };
      }
      if (countActiveUsers(bizUsers) >= bizLimits.maxUsers) {
        return { ok: false, error: "Batas pengguna paket bisnis sudah penuh." };
      }
      const updatedUser: User = {
        ...existing,
        businessId: biz.id,
        role: "employee",
        status: "aktif",
      };
      commit({
        ...prev,
        session: { userId: updatedUser.id },
        data: {
          ...prev.data,
          users: prev.data.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
          invites: prev.data.invites.map((i) =>
            i.id === invite.id
              ? { ...i, status: "accepted", acceptedBy: updatedUser.id }
              : i,
          ),
        },
      });
      return { ok: true, id: updatedUser.id };
    }

    const name = input.name.trim();
    if (name.length < 2) return { ok: false, error: "Nama minimal 2 karakter." };
    if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
    if (phone.length < 9) return { ok: false, error: "Nomor WhatsApp minimal 9 digit." };
    if (input.password.length < 6) return { ok: false, error: "Kata sandi minimal 6 karakter." };
    if (countActiveUsers(bizUsers) >= bizLimits.maxUsers) {
      return { ok: false, error: "Batas pengguna paket bisnis sudah penuh." };
    }
    const user: User = {
      id: uid("u"),
      businessId: biz.id,
      name,
      email,
      phone,
      password: input.password,
      role: "employee",
      status: "aktif",
      createdAt: new Date().toISOString(),
    };
    commit({
      ...prev,
      session: { userId: user.id },
      data: {
        ...prev.data,
        users: [...prev.data.users, user],
        invites: prev.data.invites.map((i) =>
          i.id === invite.id ? { ...i, status: "accepted", acceptedBy: user.id } : i,
        ),
      },
    });
    return { ok: true, id: user.id };
  };

  const logout = () => {
    const prev = stateRef.current;
    commit({ ...prev, session: { userId: null } });
  };

  // ---------- Setup & plan ----------
  const setupBusiness = (
    input: SetupBusinessInput,
    plan: "trial" | "free",
  ): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user) return { ok: false, error: "Sesi tidak ditemukan." };
    if (user.businessId) return { ok: false, error: "Bisnis sudah dibuat." };
    const name = input.name.trim();
    if (name.length < 2) return { ok: false, error: "Nama rental minimal 2 karakter." };
    if (input.address.trim().length < 5) return { ok: false, error: "Alamat lengkap wajib diisi." };
    if (input.city.trim().length < 2) return { ok: false, error: "Kota wajib diisi." };
    if (normalizePhone(input.whatsapp).length < 9) {
      return { ok: false, error: "Nomor WhatsApp bisnis minimal 9 digit." };
    }
    if (!EMAIL_RE.test(input.email.trim())) {
      return { ok: false, error: "Format email bisnis tidak valid." };
    }
    const now = new Date();
    const bizId = uid("biz");
    const words = name.split(/\s+/).filter(Boolean);
    const initials = words
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
    const newBusiness: Business = {
      id: bizId,
      name,
      city: input.city.trim(),
      address: input.address.trim(),
      postalCode: input.postalCode?.trim() || undefined,
      whatsapp: normalizePhone(input.whatsapp),
      email: input.email.trim().toLowerCase(),
      logoUri: input.logoUri,
      logoInitials: initials || "RK",
      plan,
      trialEndsAt: plan === "trial" ? addDays(now, TRIAL_DAYS).toISOString() : undefined,
      brands: DEFAULT_BRANDS,
      createdAt: now.toISOString(),
    };
    commit({
      ...prev,
      data: {
        ...prev.data,
        businesses: [...prev.data.businesses, newBusiness],
        users: prev.data.users.map((u) =>
          u.id === user.id ? { ...u, businessId: bizId, role: "owner" } : u,
        ),
      },
    });
    return { ok: true, id: bizId };
  };

  const setPlan = (plan: "trial" | "pro"): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah paket." };
    }
    const now = new Date();
    commit({
      ...prev,
      data: {
        ...prev.data,
        businesses: prev.data.businesses.map((b) => {
          if (b.id !== user.businessId) return b;
          if (plan === "trial") {
            return {
              ...b,
              plan: "trial",
              trialEndsAt: addDays(now, TRIAL_DAYS).toISOString(),
              planRenewsAt: undefined,
            };
          }
          return {
            ...b,
            plan: "pro",
            trialEndsAt: undefined,
            planRenewsAt: addDays(now, 30).toISOString(),
          };
        }),
      },
    });
    return { ok: true };
  };

  const resetDemo = (mode: "free" | "trial" | "pro") => {
    const now = new Date();
    const data = createSeedData(now);
    if (mode === "free") {
      data.businesses = data.businesses.map((b) => ({
        ...b,
        plan: "free" as PlanId,
        trialEndsAt: undefined,
        planRenewsAt: undefined,
      }));
      data.users = data.users.map((u) =>
        u.role === "employee" ? { ...u, status: "nonaktif" as const } : u,
      );
      data.invites = data.invites.map((i) => ({ ...i, status: "revoked" as const }));
    } else if (mode === "pro") {
      data.businesses = data.businesses.map((b) => ({
        ...b,
        plan: "pro" as PlanId,
        trialEndsAt: undefined,
        planRenewsAt: addDays(now, 30).toISOString(),
      }));
    }
    commit({
      hydrated: true,
      onboardingSeen: true,
      session: { userId: DEMO_OWNER_ID },
      data,
    });
  };

  // ---------- Profile & business ----------
  const updateProfile = (input: { name: string; email: string; phone: string }): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user) return { ok: false, error: "Sesi tidak ditemukan." };
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const phone = normalizePhone(input.phone);
    if (name.length < 2) return { ok: false, error: "Nama minimal 2 karakter." };
    if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
    if (phone.length < 9) return { ok: false, error: "Nomor WhatsApp minimal 9 digit." };
    const duplicate = prev.data.users.find(
      (u) => u.id !== user.id && (u.email.toLowerCase() === email || normalizePhone(u.phone) === phone),
    );
    if (duplicate) return { ok: false, error: "Email atau nomor HP sudah dipakai akun lain." };
    commit({
      ...prev,
      data: {
        ...prev.data,
        users: prev.data.users.map((u) =>
          u.id === user.id ? { ...u, name, email, phone } : u,
        ),
      },
    });
    return { ok: true };
  };

  const changePassword = (currentPassword: string, newPassword: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user) return { ok: false, error: "Sesi tidak ditemukan." };
    if (user.password !== currentPassword) return { ok: false, error: "Kata sandi saat ini salah." };
    if (newPassword.length < 6) return { ok: false, error: "Kata sandi baru minimal 6 karakter." };
    if (newPassword === currentPassword) {
      return { ok: false, error: "Kata sandi baru harus berbeda dari yang lama." };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        users: prev.data.users.map((u) =>
          u.id === user.id ? { ...u, password: newPassword } : u,
        ),
      },
    });
    return { ok: true };
  };

  const updateBusiness: AppContextValue["updateBusiness"] = (patch) => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah data bisnis." };
    }
    if (patch.email !== undefined && !EMAIL_RE.test(patch.email.trim())) {
      return { ok: false, error: "Format email bisnis tidak valid." };
    }
    if (patch.whatsapp !== undefined && normalizePhone(patch.whatsapp).length < 9) {
      return { ok: false, error: "Nomor WhatsApp bisnis minimal 9 digit." };
    }
    if (patch.name !== undefined && patch.name.trim().length < 2) {
      return { ok: false, error: "Nama bisnis minimal 2 karakter." };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        businesses: prev.data.businesses.map((b) => {
          if (b.id !== user.businessId) return b;
          const next: Business = { ...b, ...patch };
          if (patch.name) {
            const words = patch.name.trim().split(/\s+/).filter(Boolean);
            next.logoInitials = words
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase();
          }
          if (patch.whatsapp) next.whatsapp = normalizePhone(patch.whatsapp);
          if (patch.email) next.email = patch.email.trim().toLowerCase();
          return next;
        }),
      },
    });
    return { ok: true };
  };

  const updateBrands = (brands: BrandModel[]): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah merek & model." };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        businesses: prev.data.businesses.map((b) =>
          b.id === user.businessId ? { ...b, brands } : b,
        ),
      },
    });
    return { ok: true };
  };

  // ---------- Fleet ----------
  const saveCar = (input: CarInput, id?: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    if (user.role !== "owner") {
      return { ok: false, error: "Hanya pemilik yang dapat menambah atau mengubah mobil." };
    }
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    if (!biz) return { ok: false, error: "Bisnis tidak ditemukan." };
    const brand = input.brand.trim();
    const model = input.model.trim();
    const plate = input.plate.trim().toUpperCase();
    if (!brand || !model) return { ok: false, error: "Merek dan model wajib diisi." };
    if (!(input.year >= 1990 && input.year <= new Date().getFullYear() + 1)) {
      return { ok: false, error: "Tahun kendaraan tidak valid." };
    }
    if (plate.length < 4) return { ok: false, error: "Nomor pelat tidak valid." };
    if (!(input.pricePerDay > 0)) return { ok: false, error: "Harga sewa per hari wajib diisi." };
    if (input.deposit < 0) return { ok: false, error: "Deposit tidak boleh negatif." };
    if (!(input.seats >= 1 && input.seats <= 20)) {
      return { ok: false, error: "Jumlah kursi tidak valid." };
    }
    const bizCars = prev.data.cars.filter((c) => c.businessId === biz.id);
    if (bizCars.some((c) => c.id !== id && c.plate.toUpperCase() === plate)) {
      return { ok: false, error: "Nomor pelat sudah terdaftar di armada." };
    }
    const now = new Date().toISOString();
    let nextCars = [...prev.data.cars];
    let resultId = id ?? uid("car");

    if (id) {
      const existing = bizCars.find((c) => c.id === id);
      if (!existing) return { ok: false, error: "Mobil tidak ditemukan." };
      const editableStatus =
        existing.status === "disewa" || existing.status === "arsip"
          ? existing.status
          : input.status ?? existing.status;
      const updated: Car = {
        ...existing,
        brand,
        model,
        year: input.year,
        color: input.color.trim() || existing.color,
        plate,
        transmission: input.transmission,
        fuel: input.fuel,
        seats: input.seats,
        pricePerDay: input.pricePerDay,
        deposit: input.deposit,
        status: editableStatus,
        photos: input.photos,
        photoUri: input.photos[0],
        photoKey: input.photos.length > 0 ? undefined : input.photoKey,
        documents: input.documents,
        notes: input.notes?.trim() || undefined,
        location: {
          ...existing.location,
          address: input.address.trim() || existing.location.address,
          latitude: Number.isFinite(input.latitude) ? input.latitude : existing.location.latitude,
          longitude: Number.isFinite(input.longitude) ? input.longitude : existing.location.longitude,
          updatedAt: now,
        },
      };
      nextCars = prev.data.cars.map((c) => (c.id === id ? updated : c));
    } else {
      const activeCars = countActiveCars(bizCars);
      const bizLimits = getPlanLimits(biz.plan, biz.trialEndsAt, new Date());
      if (activeCars >= bizLimits.maxCars) {
        return {
          ok: false,
          error: "Paket Free hanya mendukung 5 mobil aktif. Upgrade ke Pro untuk menambah mobil.",
        };
      }
      const car: Car = {
        id: resultId,
        businessId: biz.id,
        brand,
        model,
        year: input.year,
        color: input.color.trim() || "Putih",
        plate,
        transmission: input.transmission,
        fuel: input.fuel,
        seats: input.seats,
        pricePerDay: input.pricePerDay,
        deposit: input.deposit,
        status: input.status && input.status !== "disewa" && input.status !== "arsip" ? input.status : "tersedia",
        photos: input.photos,
        photoUri: input.photos[0],
        photoKey: input.photos.length > 0 ? undefined : input.photoKey,
        documents: input.documents,
        notes: input.notes?.trim() || undefined,
        location: {
          latitude: Number.isFinite(input.latitude) ? input.latitude : -6.2607,
          longitude: Number.isFinite(input.longitude) ? input.longitude : 106.8139,
          address: input.address.trim() || "Jakarta Selatan",
          updatedAt: now,
          speedKph: 0,
          isOnline: true,
          signal: "kuat",
          engineOn: false,
          geofence: { name: "Area operasional", radiusKm: 5 },
        },
        createdAt: now,
      };
      nextCars = [...prev.data.cars, car];
    }
    commit({ ...prev, data: { ...prev.data, cars: nextCars } });
    return { ok: true, id: resultId };
  };

  const archiveCar = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengarsipkan mobil." };
    }
    const car = prev.data.cars.find((c) => c.id === id && c.businessId === user.businessId);
    if (!car) return { ok: false, error: "Mobil tidak ditemukan." };
    const activeBooking = prev.data.bookings.find(
      (b) =>
        b.carId === car.id &&
        ["menunggu_bayar", "akan_datang", "sedang_berjalan"].includes(b.status),
    );
    if (activeBooking) {
      return {
        ok: false,
        error: `Mobil masih punya booking aktif (${activeBooking.code}). Selesaikan atau batalkan dulu.`,
      };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        cars: prev.data.cars.map((c) => (c.id === id ? { ...c, status: "arsip" } : c)),
      },
    });
    return { ok: true };
  };

  const restoreCar = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengaktifkan mobil." };
    }
    const car = prev.data.cars.find((c) => c.id === id && c.businessId === user.businessId);
    if (!car) return { ok: false, error: "Mobil tidak ditemukan." };
    if (car.status !== "arsip") return { ok: true };
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    const bizLimits = getPlanLimits(biz?.plan ?? "free", biz?.trialEndsAt, new Date());
    const active = countActiveCars(prev.data.cars.filter((c) => c.businessId === user.businessId));
    if (active >= bizLimits.maxCars) {
      return { ok: false, error: "Kuota mobil aktif paket Free sudah penuh. Upgrade ke Pro dulu." };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        cars: prev.data.cars.map((c) => (c.id === id ? { ...c, status: "tersedia" } : c)),
      },
    });
    return { ok: true };
  };

  const setCarStatus = (id: string, status: "tersedia" | "servis"): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah status mobil." };
    }
    const car = prev.data.cars.find((c) => c.id === id && c.businessId === user.businessId);
    if (!car) return { ok: false, error: "Mobil tidak ditemukan." };
    if (car.status === "disewa") return { ok: false, error: "Mobil sedang disewa." };
    if (car.status === "arsip") return { ok: false, error: "Aktifkan kembali mobil dari arsip dulu." };
    commit({
      ...prev,
      data: {
        ...prev.data,
        cars: prev.data.cars.map((c) => (c.id === id ? { ...c, status } : c)),
      },
    });
    return { ok: true };
  };

  // ---------- Customers ----------
  const saveCustomer = (input: CustomerInput, id?: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const name = input.name.trim();
    const phone = normalizePhone(input.phone);
    if (name.length < 2) return { ok: false, error: "Nama pelanggan minimal 2 karakter." };
    if (phone.length < 9) return { ok: false, error: "Nomor WhatsApp minimal 9 digit." };
    if (input.email && input.email.trim() && !EMAIL_RE.test(input.email.trim())) {
      return { ok: false, error: "Format email tidak valid." };
    }
    const bizCustomers = prev.data.customers.filter((c) => c.businessId === user.businessId);
    if (
      bizCustomers.some(
        (c) => c.id !== id && normalizePhone(c.phone) === phone,
      )
    ) {
      return { ok: false, error: "Nomor WhatsApp sudah terdaftar sebagai pelanggan." };
    }
    let resultId = id ?? uid("cust");
    let nextCustomers = [...prev.data.customers];
    if (id) {
      const existing = bizCustomers.find((c) => c.id === id);
      if (!existing) return { ok: false, error: "Pelanggan tidak ditemukan." };
      const updated: Customer = {
        ...existing,
        name,
        phone,
        email: input.email?.trim().toLowerCase() || undefined,
        address: input.address?.trim() || undefined,
        nik: input.nik?.replace(/\D/g, "") || undefined,
        simNumber: input.simNumber?.trim() || undefined,
        simExpiry: input.simExpiry,
        notes: input.notes?.trim() || undefined,
      };
      nextCustomers = prev.data.customers.map((c) => (c.id === id ? updated : c));
    } else {
      const created: Customer = {
        id: resultId,
        businessId: user.businessId,
        name,
        phone,
        email: input.email?.trim().toLowerCase() || undefined,
        address: input.address?.trim() || undefined,
        nik: input.nik?.replace(/\D/g, "") || undefined,
        simNumber: input.simNumber?.trim() || undefined,
        simExpiry: input.simExpiry,
        notes: input.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      nextCustomers = [...prev.data.customers, created];
    }
    commit({ ...prev, data: { ...prev.data, customers: nextCustomers } });
    return { ok: true, id: resultId };
  };

  const toggleBlacklist = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah status blacklist." };
    }
    const customer = prev.data.customers.find(
      (c) => c.id === id && c.businessId === user.businessId,
    );
    if (!customer) return { ok: false, error: "Pelanggan tidak ditemukan." };
    commit({
      ...prev,
      data: {
        ...prev.data,
        customers: prev.data.customers.map((c) =>
          c.id === id ? { ...c, isBlacklisted: !c.isBlacklisted } : c,
        ),
      },
    });
    return { ok: true };
  };

  // ---------- Bookings ----------
  const createBooking = (input: CreateBookingInput): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    if (!biz) return { ok: false, error: "Bisnis tidak ditemukan." };
    const car = prev.data.cars.find(
      (c) => c.id === input.carId && c.businessId === biz.id,
    );
    if (!car) return { ok: false, error: "Pilih mobil terlebih dahulu." };
    const customer = prev.data.customers.find(
      (c) => c.id === input.customerId && c.businessId === biz.id,
    );
    if (!customer) return { ok: false, error: "Pilih pelanggan terlebih dahulu." };
    if (customer.isBlacklisted) {
      return { ok: false, error: "Pelanggan berstatus blacklist. Hapus blacklist terlebih dahulu." };
    }
    const start = new Date(input.startAt);
    const end = new Date(input.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      return { ok: false, error: "Tanggal kembali harus setelah tanggal ambil." };
    }
    if (start.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
      return { ok: false, error: "Tanggal ambil tidak boleh di masa lalu." };
    }
    const bizBookings = prev.data.bookings.filter((b) => b.businessId === biz.id);
    if (!isCarAvailable(car, bizBookings, start, end)) {
      return { ok: false, error: "Mobil tidak tersedia pada jadwal tersebut." };
    }
    const quote = quoteBooking({
      pricePerDay: car.pricePerDay,
      startAt: start,
      endAt: end,
      addonDelivery: input.addonDelivery,
    });
    const id = uid("bk");
    const maxCode = bizBookings.reduce((max, b) => {
      const n = Number(b.code.replace(/\D/g, ""));
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    const code = `BK-${String(maxCode + 1).padStart(3, "0")}`;
    const nowIso = new Date().toISOString();
    const method = input.paymentMethod ?? "transfer";
    const booking: Booking = {
      id,
      businessId: biz.id,
      code,
      carId: car.id,
      customerId: customer.id,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      durationDays: quote.days,
      pricePerDay: quote.pricePerDay,
      rentalSubtotal: quote.rentalSubtotal,
      addonDelivery: input.addonDelivery,
      addonFee: quote.addonFee,
      totalBill: quote.totalBill,
      status: initialBookingStatus(input.initialOption),
      pickupLocation: input.pickupLocation?.trim() || biz.address,
      returnLocation: input.pickupLocation?.trim() || biz.address,
      notes: input.notes?.trim() || undefined,
      createdAt: nowIso,
      createdBy: user.id,
      initialOption: input.initialOption,
      initialPaymentMethod: input.initialOption === "nanti" ? undefined : method,
    };
    const newPayments: Payment[] = [];
    const initialAmount = initialPaymentAmount(input.initialOption, quote.totalBill);
    if (input.initialOption !== "nanti" && initialAmount > 0) {
      newPayments.push({
        id: uid("pay"),
        businessId: biz.id,
        bookingId: id,
        type: input.initialOption === "lunas" ? "pelunasan" : "dp",
        amount: initialAmount,
        method,
        date: nowIso,
        note: input.initialOption === "lunas" ? "Lunas di muka" : "DP 50%",
        isInitial: true,
      });
    }
    if (input.depositPaid && car.deposit > 0) {
      newPayments.push({
        id: uid("pay"),
        businessId: biz.id,
        bookingId: id,
        type: "deposit",
        amount: car.deposit,
        method,
        date: nowIso,
        note: "Deposit jaminan",
      });
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        bookings: [...prev.data.bookings, booking],
        payments: [...prev.data.payments, ...newPayments],
      },
    });
    return { ok: true, id };
  };

  const addPayment = (input: PaymentInput): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const booking = prev.data.bookings.find(
      (b) => b.id === input.bookingId && b.businessId === user.businessId,
    );
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };
    if (booking.status === "batal") {
      return { ok: false, error: "Booking yang dibatalkan tidak dapat menerima pembayaran." };
    }
    const amount = Math.round(input.amount);
    if (!(amount > 0)) return { ok: false, error: "Nominal pembayaran harus lebih dari Rp0." };
    if (input.type === "dp" || input.type === "pelunasan") {
      const totals = bookingTotals(booking, prev.data.payments);
      if (totals.remaining <= 0) {
        return { ok: false, error: "Tagihan booking ini sudah lunas." };
      }
      if (amount > totals.remaining) {
        return {
          ok: false,
          error: "Nominal melebihi sisa tagihan. Gunakan jenis Deposit untuk kelebihan dana jaminan.",
        };
      }
    }
    const nowIso = input.date ?? new Date().toISOString();
    const payment: Payment = {
      id: uid("pay"),
      businessId: user.businessId,
      bookingId: booking.id,
      type: input.type,
      amount,
      method: input.method,
      date: nowIso,
      note: input.note?.trim() || undefined,
    };
    const nextBookings = prev.data.bookings.map((b) =>
      b.id === booking.id && b.status === "menunggu_bayar" && input.type !== "deposit"
        ? { ...b, status: "akan_datang" as const }
        : b,
    );
    commit({
      ...prev,
      data: {
        ...prev.data,
        payments: [...prev.data.payments, payment],
        bookings: nextBookings,
      },
    });
    return { ok: true, id: payment.id };
  };

  const cancelBooking = (id: string, reason: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const booking = prev.data.bookings.find(
      (b) => b.id === id && b.businessId === user.businessId,
    );
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };
    if (booking.status !== "menunggu_bayar" && booking.status !== "akan_datang") {
      return {
        ok: false,
        error:
          booking.status === "sedang_berjalan"
            ? "Booking sedang berjalan. Selesaikan lewat check-in."
            : "Booking ini tidak dapat dibatalkan.",
      };
    }
    const nowIso = new Date().toISOString();
    const own = prev.data.payments.filter((p) => p.bookingId === booking.id);
    const sum = (t: Payment["type"]) =>
      own.filter((p) => p.type === t).reduce((total, p) => total + p.amount, 0);
    const netPaid = Math.max(
      0,
      sum("dp") + sum("pelunasan") + sum("deposit") - sum("refund"),
    );
    const refund: Payment[] =
      netPaid > 0
        ? [
            {
              id: uid("pay"),
              businessId: booking.businessId,
              bookingId: booking.id,
              type: "refund",
              amount: netPaid,
              method: "transfer",
              date: nowIso,
              note: "Refund pembatalan",
            },
          ]
        : [];
    commit({
      ...prev,
      data: {
        ...prev.data,
        bookings: prev.data.bookings.map((b) =>
          b.id === booking.id
            ? {
                ...b,
                status: "batal" as const,
                cancelledAt: nowIso,
                cancelReason: reason.trim() || "Dibatalkan",
              }
            : b,
        ),
        payments: [...prev.data.payments, ...refund],
      },
    });
    return { ok: true };
  };

  const checkoutBooking = (id: string, input: CheckoutInput): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const booking = prev.data.bookings.find(
      (b) => b.id === id && b.businessId === user.businessId,
    );
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };
    if (booking.status !== "akan_datang") {
      return { ok: false, error: "Hanya booking berstatus Akan Datang yang dapat di-check-out." };
    }
    if (!(input.odometer > 0)) return { ok: false, error: "Odometer awal wajib diisi." };
    if (input.photos.length < 1) return { ok: false, error: "Tambahkan minimal 1 foto kondisi mobil." };
    if (!input.signedBy.trim()) return { ok: false, error: "Tanda tangan penerima wajib diisi." };
    const checks = Object.values(input.checklist);
    if (checks.some((v) => !v)) {
      return { ok: false, error: "Semua kelengkapan checklist harus dicentang." };
    }
    const nowIso = new Date().toISOString();
    const car = prev.data.cars.find((c) => c.id === booking.carId);
    commit({
      ...prev,
      data: {
        ...prev.data,
        bookings: prev.data.bookings.map((b) =>
          b.id === booking.id
            ? {
                ...b,
                status: "sedang_berjalan" as const,
                checkout: {
                  at: nowIso,
                  odometer: Math.round(input.odometer),
                  fuelPercent: Math.max(0, Math.min(100, Math.round(input.fuelPercent))),
                  photos: input.photos,
                  checklist: input.checklist,
                  signedBy: input.signedBy.trim(),
                  notes: input.notes?.trim() || undefined,
                },
              }
            : b,
        ),
        cars: prev.data.cars.map((c) =>
          c.id === car?.id
            ? {
                ...c,
                status: "disewa" as const,
                location: { ...c.location, updatedAt: nowIso, engineOn: true },
              }
            : c,
        ),
      },
    });
    return { ok: true, id: booking.id };
  };

  const checkinBooking = (id: string, input: CheckinInput): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || !user.businessId) return { ok: false, error: "Sesi tidak ditemukan." };
    const booking = prev.data.bookings.find(
      (b) => b.id === id && b.businessId === user.businessId,
    );
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };
    if (booking.status !== "sedang_berjalan" || !booking.checkout) {
      return { ok: false, error: "Hanya booking Sedang Berjalan yang dapat di-check-in." };
    }
    if (!(input.odometer >= booking.checkout.odometer)) {
      return {
        ok: false,
        error: `Odometer akhir tidak boleh kurang dari odometer check-out (${booking.checkout.odometer} km).`,
      };
    }
    if (input.photos.length < 1) return { ok: false, error: "Tambahkan minimal 1 foto kondisi mobil." };
    const nowIso = input.actualReturnAt ?? new Date().toISOString();
    const depositHeld = bookingTotals(booking, prev.data.payments).depositPaid;
    const fees = calculateCheckinFees({
      pricePerDay: booking.pricePerDay,
      durationDays: booking.durationDays,
      startOdometer: booking.checkout.odometer,
      endOdometer: input.odometer,
      scheduledEndAt: booking.endAt,
      actualReturnAt: nowIso,
      fuelFee: Math.max(0, input.fuelFee),
      damageFee: Math.max(0, input.damageFee),
      depositHeld,
    });
    const car = prev.data.cars.find((c) => c.id === booking.carId);
    commit({
      ...prev,
      data: {
        ...prev.data,
        bookings: prev.data.bookings.map((b) =>
          b.id === booking.id
            ? {
                ...b,
                status: "selesai" as const,
                checkin: {
                  at: nowIso,
                  odometer: Math.round(input.odometer),
                  fuelPercent: Math.max(0, Math.min(100, Math.round(input.fuelPercent))),
                  photos: input.photos,
                  notes: input.notes?.trim() || undefined,
                  lateHours: fees.lateHours,
                  lateFee: fees.lateFee,
                  extraKm: fees.extraKm,
                  extraKmFee: fees.extraKmFee,
                  fuelFee: Math.max(0, input.fuelFee),
                  damageFee: Math.max(0, input.damageFee),
                  totalAdditional: fees.totalAdditional,
                  depositHeld,
                  depositUsed: fees.depositUsed,
                  depositReturned: fees.depositReturned,
                },
              }
            : b,
        ),
        cars: prev.data.cars.map((c) =>
          c.id === car?.id
            ? {
                ...c,
                status: "tersedia" as const,
                location: {
                  ...c.location,
                  updatedAt: nowIso,
                  speedKph: 0,
                  engineOn: false,
                },
              }
            : c,
        ),
      },
    });
    return { ok: true, id: booking.id };
  };

  // ---------- Team ----------
  const inviteEmployee = (input: { name: string; contact: string }): InviteResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengundang karyawan." };
    }
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    if (!biz) return { ok: false, error: "Bisnis tidak ditemukan." };
    const name = input.name.trim();
    const contact = input.contact.trim();
    if (name.length < 2) return { ok: false, error: "Nama karyawan minimal 2 karakter." };
    if (contact.length < 5) return { ok: false, error: "Nomor WhatsApp atau email tidak valid." };
    const bizLimits = getPlanLimits(biz.plan, biz.trialEndsAt, new Date());
    const bizUsers = prev.data.users.filter((u) => u.businessId === biz.id);
    const bizInvites = prev.data.invites.filter((i) => i.businessId === biz.id);
    const used = countActiveUsers(bizUsers) + countPendingInvites(bizInvites);
    if (used >= bizLimits.maxUsers) {
      return {
        ok: false,
        error:
          bizLimits.maxUsers === 1
            ? "Paket Free hanya untuk 1 pemilik. Upgrade ke Pro untuk mengundang karyawan."
            : "Batas 5 pengguna paket Pro sudah tercapai.",
      };
    }
    const pendingCodes = new Set(
      bizInvites.filter((i) => i.status === "pending").map((i) => i.code),
    );
    let code = "";
    for (let i = 0; i < 20; i++) {
      const candidate = String(Math.floor(100000 + Math.random() * 900000));
      if (!pendingCodes.has(candidate)) {
        code = candidate;
        break;
      }
    }
    if (!code) code = String(Date.now()).slice(-6);
    const now = new Date();
    const invite: Invite = {
      id: uid("inv"),
      businessId: biz.id,
      name,
      contact,
      code,
      role: "employee",
      status: "pending",
      createdAt: now.toISOString(),
      expiresAt: addDays(now, INVITE_VALID_DAYS).toISOString(),
    };
    commit({
      ...prev,
      data: { ...prev.data, invites: [...prev.data.invites, invite] },
    });
    return { ok: true, id: invite.id, code };
  };

  const revokeInvite = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat membatalkan undangan." };
    }
    const invite = prev.data.invites.find(
      (i) => i.id === id && i.businessId === user.businessId,
    );
    if (!invite) return { ok: false, error: "Undangan tidak ditemukan." };
    commit({
      ...prev,
      data: {
        ...prev.data,
        invites: prev.data.invites.map((i) =>
          i.id === id ? { ...i, status: "revoked" } : i,
        ),
      },
    });
    return { ok: true };
  };

  const setUserStatus = (id: string, status: "aktif" | "nonaktif"): ActionResult => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) {
      return { ok: false, error: "Hanya pemilik yang dapat mengubah status karyawan." };
    }
    if (user.id === id) return { ok: false, error: "Anda tidak dapat menonaktifkan akun sendiri." };
    const target = prev.data.users.find(
      (u) => u.id === id && u.businessId === user.businessId,
    );
    if (!target) return { ok: false, error: "Karyawan tidak ditemukan." };
    if (target.role === "owner") return { ok: false, error: "Akun pemilik tidak dapat diubah." };
    if (status === "aktif" && target.status !== "aktif") {
      const biz = prev.data.businesses.find((b) => b.id === user.businessId);
      const bizLimits = getPlanLimits(biz?.plan ?? "free", biz?.trialEndsAt, new Date());
      const bizUsers = prev.data.users.filter((u) => u.businessId === user.businessId);
      const bizInvites = prev.data.invites.filter((i) => i.businessId === user.businessId);
      const used = countActiveUsers(bizUsers) + countPendingInvites(bizInvites);
      if (used >= bizLimits.maxUsers) {
        return { ok: false, error: "Batas pengguna paket sudah tercapai. Batalkan undangan atau upgrade paket." };
      }
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        users: prev.data.users.map((u) => (u.id === id ? { ...u, status } : u)),
      },
    });
    return { ok: true };
  };

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      currentUser,
      business,
      role: currentUser?.role ?? null,
      isOwner: currentUser?.role === "owner",
      effectivePlan,
      limits,
      businessUsers,
      businessInvites,
      businessCars,
      businessCustomers,
      businessBookings,
      businessPayments,
      completeOnboarding,
      login,
      quickLogin,
      register,
      resetPassword,
      acceptInvite,
      logout,
      setupBusiness,
      setPlan,
      resetDemo,
      updateProfile,
      changePassword,
      updateBusiness,
      updateBrands,
      saveCar,
      archiveCar,
      restoreCar,
      setCarStatus,
      saveCustomer,
      toggleBlacklist,
      createBooking,
      addPayment,
      cancelBooking,
      checkoutBooking,
      checkinBooking,
      inviteEmployee,
      revokeInvite,
      setUserStatus,
    }),
    // Actions close over commit/stateRef (stable) and derived values; refreshing
    // the context whenever state changes keeps screens in sync with persisted data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state,
      currentUser,
      business,
      effectivePlan,
      limits,
      businessUsers,
      businessInvites,
      businessCars,
      businessCustomers,
      businessBookings,
      businessPayments,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp harus dipakai di dalam AppProvider");
  return ctx;
}

export { DEMO_INVITE_CODE, DEMO_EMPLOYEE_ID };

/** Derived helpers yang dipakai beberapa layar. */
export function bookingPaymentStatus(booking: Booking, payments: Payment[]) {
  return paymentStatusFor(booking, payments);
}
