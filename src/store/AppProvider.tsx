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

import { DEMO_PASSWORD } from "@/domain/constants";
import { paymentStatusFor, bookingTotals } from "@/domain/booking";
import { isCarAvailable } from "@/domain/availability";
import { formatRupiah, normalizePhone } from "@/domain/format";
import {
  countActiveCars,
  countActiveUsers,
  getEffectivePlan,
  getPlanLimits,
  type PlanLimits,
} from "@/domain/plan";
import { quoteBooking } from "@/domain/pricing";
import type {
  AppState,
  Booking,
  Business,
  Car,
  Customer,
  EffectivePlan,
  Payment,
  PlanId,
  Role,
  User,
} from "@/domain/types";

import { createSeedData, DEMO_OWNER_ID } from "@/data/seed";
import { emptyData, loadState, saveState } from "@/data/storage";

import type {
  ActionResult,
  CarInput,
  CheckinInput,
  CheckoutInput,
  CreateBookingInput,
  CustomerInput,
  EmployeeInput,
  PaymentInput,
} from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const findByEmail = (users: User[], email: string) =>
  users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

const clampPercent = (value: number | undefined): number | undefined =>
  value === undefined || Number.isNaN(value)
    ? undefined
    : Math.max(0, Math.min(100, Math.round(value)));

export interface AppContextValue {
  state: AppState;
  currentUser: User | null;
  business: Business | null;
  role: Role | null;
  isOwner: boolean;
  effectivePlan: EffectivePlan;
  limits: PlanLimits;
  businessUsers: User[];
  businessCars: Car[];
  businessCustomers: Customer[];
  businessBookings: Booking[];
  businessPayments: Payment[];
  // auth
  login: (identifier: string, password: string) => ActionResult;
  quickLogin: (role: Role) => ActionResult;
  logout: () => void;
  // plan
  setPlan: (plan: PlanId) => ActionResult;
  resetDemo: (mode: PlanId) => void;
  // profile & business
  updateProfile: (input: { name: string; email: string; phone: string }) => ActionResult;
  changePassword: (currentPassword: string, newPassword: string) => ActionResult;
  updateBusiness: (
    patch: Partial<
      Pick<
        Business,
        "name" | "city" | "address" | "postalCode" | "whatsapp" | "email" | "logoUri"
      >
    >,
  ) => ActionResult;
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
  addEmployee: (input: EmployeeInput) => ActionResult;
  setUserStatus: (id: string, status: "aktif" | "nonaktif") => ActionResult;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AppState>(() => ({
    hydrated: false,
    session: { userId: null },
    data: emptyData(),
  }));
  const stateRef = useRef(state);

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
  const effectivePlan: EffectivePlan = getEffectivePlan(business?.plan ?? "free");
  const limits = getPlanLimits(business?.plan ?? "free");

  const businessUsers = useMemo(
    () => (business ? state.data.users.filter((u) => u.businessId === business.id) : []),
    [business, state.data.users],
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

  const getOwner = (): User | null => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user || user.role !== "owner" || !user.businessId) return null;
    return user;
  };

  // ---------- Auth ----------
  const login = (identifier: string, password: string): ActionResult => {
    const prev = stateRef.current;
    const id = identifier.trim().toLowerCase();
    const phone = normalizePhone(identifier);
    const user = prev.data.users.find(
      (u) =>
        u.email.toLowerCase() === id ||
        (phone.length >= 8 && normalizePhone(u.phone ?? "") === phone),
    );
    if (!user) return { ok: false, error: "Email atau nomor HP belum terdaftar." };
    if (user.password !== password) return { ok: false, error: "Kata sandi tidak sesuai." };
    if (user.status !== "aktif" || !user.businessId) {
      return { ok: false, error: "Akun Anda dinonaktifkan. Hubungi pemilik bisnis." };
    }
    commit({ ...prev, session: { userId: user.id } });
    return { ok: true, id: user.id };
  };

  const quickLogin = (role: Role): ActionResult => {
    const email = role === "owner" ? "budi@rentalbudi.id" : "dedi@rentalbudi.id";
    return login(email, DEMO_PASSWORD);
  };

  const logout = () => {
    const prev = stateRef.current;
    commit({ ...prev, session: { userId: null } });
  };

  // ---------- Plan ----------
  const setPlan = (plan: PlanId): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    const bizCars = prev.data.cars.filter((c) => c.businessId === user.businessId);
    if (plan === "free" && countActiveCars(bizCars) > 5) {
      return {
        ok: false,
        error: "Paket Free hanya mendukung 5 mobil aktif. Arsipkan mobil berlebih terlebih dahulu.",
      };
    }
    commit({
      ...prev,
      data: {
        ...prev.data,
        businesses: prev.data.businesses.map((b) =>
          b.id === user.businessId ? { ...b, plan } : b,
        ),
        users: prev.data.users.map((u) =>
          u.businessId === user.businessId && u.role === "employee" && plan === "free"
            ? { ...u, status: "nonaktif" as const }
            : u,
        ),
      },
    });
    return { ok: true };
  };

  const resetDemo = (mode: PlanId) => {
    const data = createSeedData(new Date());
    if (mode === "free") {
      data.businesses = data.businesses.map((b) => ({ ...b, plan: "free" as const }));
      data.users = data.users.map((u) =>
        u.role === "employee" ? { ...u, status: "nonaktif" as const } : u,
      );
    } else {
      data.businesses = data.businesses.map((b) => ({ ...b, plan: "pro" as const }));
    }
    commit({
      hydrated: true,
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
      (u) => u.id !== user.id && (u.email.toLowerCase() === email || normalizePhone(u.phone ?? "") === phone),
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
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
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

  // ---------- Fleet ----------
  const saveCar = (input: CarInput, id?: string): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    if (!biz) return { ok: false, error: "Bisnis tidak ditemukan." };
    const brand = input.brand.trim();
    const model = input.model.trim();
    const plate = input.plate.trim().toUpperCase();
    if (!brand || !model) return { ok: false, error: "Merek dan model wajib diisi." };
    if (plate.length < 4) return { ok: false, error: "Nomor pelat tidak valid." };
    if (!(input.pricePerDay > 0)) return { ok: false, error: "Tarif sewa per hari wajib diisi." };
    const bizCars = prev.data.cars.filter((c) => c.businessId === biz.id);
    if (bizCars.some((c) => c.id !== id && c.plate.toUpperCase() === plate)) {
      return { ok: false, error: "Nomor pelat sudah terdaftar di armada." };
    }
    const now = new Date().toISOString();
    const photoUri = input.photoUri?.trim() || undefined;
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
        plate,
        pricePerDay: input.pricePerDay,
        status: editableStatus,
        photoUri,
        photoKey: photoUri ? undefined : input.photoKey ?? existing.photoKey,
      };
      nextCars = prev.data.cars.map((c) => (c.id === id ? updated : c));
    } else {
      const activeCars = countActiveCars(bizCars);
      const bizLimits = getPlanLimits(biz.plan);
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
        plate,
        pricePerDay: input.pricePerDay,
        status: input.status && input.status !== "disewa" && input.status !== "arsip" ? input.status : "tersedia",
        photoUri,
        photoKey: photoUri ? undefined : input.photoKey,
        createdAt: now,
      };
      nextCars = [...prev.data.cars, car];
    }
    commit({ ...prev, data: { ...prev.data, cars: nextCars } });
    return { ok: true, id: resultId };
  };

  const archiveCar = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    const car = prev.data.cars.find((c) => c.id === id && c.businessId === user.businessId);
    if (!car) return { ok: false, error: "Mobil tidak ditemukan." };
    const activeBooking = prev.data.bookings.find(
      (b) =>
        b.carId === car.id &&
        (b.status === "akan_datang" || b.status === "sedang_berjalan"),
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
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    const car = prev.data.cars.find((c) => c.id === id && c.businessId === user.businessId);
    if (!car) return { ok: false, error: "Mobil tidak ditemukan." };
    if (car.status !== "arsip") return { ok: true };
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    const bizLimits = getPlanLimits(biz?.plan ?? "free");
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
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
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
    const bizCustomers = prev.data.customers.filter((c) => c.businessId === user.businessId);
    if (bizCustomers.some((c) => c.id !== id && normalizePhone(c.phone) === phone)) {
      return { ok: false, error: "Nomor WhatsApp sudah terdaftar sebagai pelanggan." };
    }
    const resultId = id ?? uid("cust");
    let nextCustomers = [...prev.data.customers];
    if (id) {
      const existing = bizCustomers.find((c) => c.id === id);
      if (!existing) return { ok: false, error: "Pelanggan tidak ditemukan." };
      const updated: Customer = {
        ...existing,
        name,
        phone,
        address: input.address?.trim() || undefined,
      };
      nextCustomers = prev.data.customers.map((c) => (c.id === id ? updated : c));
    } else {
      const created: Customer = {
        id: resultId,
        businessId: user.businessId,
        name,
        phone,
        address: input.address?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      nextCustomers = [...prev.data.customers, created];
    }
    commit({ ...prev, data: { ...prev.data, customers: nextCustomers } });
    return { ok: true, id: resultId };
  };

  const toggleBlacklist = (id: string): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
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
    const car = prev.data.cars.find((c) => c.id === input.carId && c.businessId === biz.id);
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
    const quote = quoteBooking({ pricePerDay: car.pricePerDay, startAt: start, endAt: end });
    const id = uid("bk");
    const maxCode = bizBookings.reduce((max, b) => {
      const n = Number(b.code.replace(/\D/g, ""));
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    const code = `BK-${String(maxCode + 1).padStart(3, "0")}`;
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
      totalBill: quote.totalBill,
      status: "akan_datang",
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
      createdBy: user.id,
    };
    commit({
      ...prev,
      data: { ...prev.data, bookings: [...prev.data.bookings, booking] },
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
    const totals = bookingTotals(booking, prev.data.payments);
    if (totals.remaining <= 0) return { ok: false, error: "Tagihan booking ini sudah lunas." };
    if (amount > totals.remaining) {
      return {
        ok: false,
        error: `Nominal melebihi sisa tagihan (${formatRupiah(totals.remaining)}).`,
      };
    }
    const payment: Payment = {
      id: uid("pay"),
      businessId: user.businessId,
      bookingId: booking.id,
      type: amount >= totals.remaining ? "pelunasan" : "dp",
      amount,
      method: input.method,
      date: input.date ?? new Date().toISOString(),
      note: input.note?.trim() || undefined,
    };
    commit({
      ...prev,
      data: { ...prev.data, payments: [...prev.data.payments, payment] },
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
    if (booking.status !== "akan_datang") {
      return {
        ok: false,
        error:
          booking.status === "sedang_berjalan"
            ? "Booking sedang berjalan. Selesaikan lewat check-in."
            : "Booking ini tidak dapat dibatalkan.",
      };
    }
    const nowIso = new Date().toISOString();
    const totals = bookingTotals(booking, prev.data.payments);
    const refund: Payment[] =
      totals.billPaid > 0
        ? [
            {
              id: uid("pay"),
              businessId: booking.businessId,
              bookingId: booking.id,
              type: "refund",
              amount: totals.billPaid,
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
    if (input.odometer !== undefined && input.odometer < 0) {
      return { ok: false, error: "Odometer tidak boleh negatif." };
    }
    const nowIso = new Date().toISOString();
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
                  odometer: input.odometer !== undefined ? Math.round(input.odometer) : undefined,
                  fuelPercent: clampPercent(input.fuelPercent),
                  notes: input.notes?.trim() || undefined,
                },
              }
            : b,
        ),
        cars: prev.data.cars.map((c) =>
          c.id === booking.carId ? { ...c, status: "disewa" as const } : c,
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
    if (booking.status !== "sedang_berjalan") {
      return { ok: false, error: "Hanya booking Sedang Berjalan yang dapat di-check-in." };
    }
    const startOdometer = booking.checkout?.odometer;
    if (
      input.odometer !== undefined &&
      startOdometer !== undefined &&
      input.odometer < startOdometer
    ) {
      return {
        ok: false,
        error: `Odometer akhir tidak boleh kurang dari odometer check-out (${startOdometer} km).`,
      };
    }
    if (input.extraFee < 0) return { ok: false, error: "Biaya tambahan tidak boleh negatif." };
    const nowIso = new Date().toISOString();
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
                  odometer: input.odometer !== undefined ? Math.round(input.odometer) : undefined,
                  fuelPercent: clampPercent(input.fuelPercent),
                  notes: input.notes?.trim() || undefined,
                  extraFee: Math.max(0, Math.round(input.extraFee)),
                },
              }
            : b,
        ),
        cars: prev.data.cars.map((c) =>
          c.id === booking.carId ? { ...c, status: "tersedia" as const } : c,
        ),
      },
    });
    return { ok: true, id: booking.id };
  };

  // ---------- Team ----------
  const addEmployee = (input: EmployeeInput): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    const biz = prev.data.businesses.find((b) => b.id === user.businessId);
    if (!biz) return { ok: false, error: "Bisnis tidak ditemukan." };
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (name.length < 2) return { ok: false, error: "Nama karyawan minimal 2 karakter." };
    if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
    if (input.password.length < 6) return { ok: false, error: "Kata sandi minimal 6 karakter." };
    if (findByEmail(prev.data.users, email)) {
      return { ok: false, error: "Email sudah dipakai akun lain." };
    }
    const bizLimits = getPlanLimits(biz.plan);
    const bizUsers = prev.data.users.filter((u) => u.businessId === biz.id);
    if (countActiveUsers(bizUsers) >= bizLimits.maxUsers) {
      return {
        ok: false,
        error:
          bizLimits.maxUsers === 1
            ? "Paket Free hanya untuk 1 pengguna (pemilik). Upgrade ke Pro untuk menambah karyawan."
            : "Batas 5 pengguna paket Pro sudah tercapai.",
      };
    }
    const employee: User = {
      id: uid("u"),
      businessId: biz.id,
      name,
      email,
      password: input.password,
      role: "employee",
      status: "aktif",
      createdAt: new Date().toISOString(),
    };
    commit({
      ...prev,
      data: { ...prev.data, users: [...prev.data.users, employee] },
    });
    return { ok: true, id: employee.id };
  };

  const setUserStatus = (id: string, status: "aktif" | "nonaktif"): ActionResult => {
    const prev = stateRef.current;
    const user = getOwner();
    if (!user) return { ok: false, error: "Hanya pemilik bisnis yang dapat melakukan ini." };
    if (user.id === id) return { ok: false, error: "Anda tidak dapat menonaktifkan akun sendiri." };
    const target = prev.data.users.find(
      (u) => u.id === id && u.businessId === user.businessId,
    );
    if (!target) return { ok: false, error: "Karyawan tidak ditemukan." };
    if (target.role === "owner") return { ok: false, error: "Akun pemilik tidak dapat diubah." };
    if (status === "aktif" && target.status !== "aktif") {
      const biz = prev.data.businesses.find((b) => b.id === user.businessId);
      const bizLimits = getPlanLimits(biz?.plan ?? "free");
      const bizUsers = prev.data.users.filter((u) => u.businessId === user.businessId);
      if (countActiveUsers(bizUsers) >= bizLimits.maxUsers) {
        return { ok: false, error: "Batas pengguna paket sudah tercapai. Upgrade paket dulu." };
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
      businessCars,
      businessCustomers,
      businessBookings,
      businessPayments,
      login,
      quickLogin,
      logout,
      setPlan,
      resetDemo,
      updateProfile,
      changePassword,
      updateBusiness,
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
      addEmployee,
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

/** Derived helper yang dipakai beberapa layar. */
export function bookingPaymentStatus(booking: Booking, payments: Payment[]) {
  return paymentStatusFor(booking, payments);
}
