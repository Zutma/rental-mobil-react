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
import { paymentStatusFor } from "@/domain/booking";
import { getEffectivePlan, getPlanLimits, type PlanLimits } from "@/domain/plan";
import type {
  AppData,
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
import {
  mapBooking,
  mapBusiness,
  mapCar,
  mapCustomer,
  mapPayment,
  mapUser,
  type BookingRow,
  type BusinessRow,
  type CarRow,
  type CustomerRow,
  type PaymentRow,
  type UserRow,
} from "@/services/mappers";
import {
  friendlyAuthError,
  friendlySupabaseError,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
  SUPABASE_SETUP_MESSAGE,
  supabase,
  supabaseConfigured,
} from "@/services/supabase";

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

const emptyData = (): AppData => ({
  businesses: [],
  users: [],
  cars: [],
  customers: [],
  bookings: [],
  payments: [],
});

const loggedOutState = (hydrated = true): AppState => ({
  hydrated,
  session: { userId: null },
  data: emptyData(),
});

type RpcResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function rpcCall<T>(fn: string, args: Record<string, unknown>): Promise<RpcResult<T>> {
  if (!supabaseConfigured) return { ok: false, error: SUPABASE_SETUP_MESSAGE };
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) {
      return { ok: false, error: friendlySupabaseError(error, "Gagal menyimpan perubahan.") };
    }
    return { ok: true, data: data as T };
  } catch (error) {
    return {
      ok: false,
      error: isNetworkError(error)
        ? NETWORK_ERROR_MESSAGE
        : friendlySupabaseError(error, "Gagal menyimpan perubahan."),
    };
  }
}

type LoadWorkspaceResult = { ok: true } | { ok: false; error: string; signOut?: boolean };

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
  configError: string | null;
  syncError: string | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
  // auth
  login: (identifier: string, password: string) => Promise<ActionResult>;
  quickLogin: (role: Role) => Promise<ActionResult>;
  logout: () => Promise<void>;
  // plan
  setPlan: (plan: PlanId) => Promise<ActionResult>;
  resetDemo: (mode: PlanId) => Promise<ActionResult>;
  // profile & business
  updateProfile: (input: { name: string; email: string; phone: string }) => Promise<ActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;
  updateBusiness: (
    patch: Partial<
      Pick<
        Business,
        "name" | "city" | "address" | "postalCode" | "whatsapp" | "email" | "logoUri"
      >
    >,
  ) => Promise<ActionResult>;
  // fleet
  saveCar: (input: CarInput, id?: string) => Promise<ActionResult>;
  archiveCar: (id: string) => Promise<ActionResult>;
  restoreCar: (id: string) => Promise<ActionResult>;
  setCarStatus: (id: string, status: "tersedia" | "servis") => Promise<ActionResult>;
  // customers
  saveCustomer: (input: CustomerInput, id?: string) => Promise<ActionResult>;
  toggleBlacklist: (id: string) => Promise<ActionResult>;
  // bookings
  createBooking: (input: CreateBookingInput) => Promise<ActionResult>;
  addPayment: (input: PaymentInput) => Promise<ActionResult>;
  cancelBooking: (id: string, reason: string) => Promise<ActionResult>;
  checkoutBooking: (id: string, input: CheckoutInput) => Promise<ActionResult>;
  checkinBooking: (id: string, input: CheckinInput) => Promise<ActionResult>;
  // team
  addEmployee: (input: EmployeeInput) => Promise<ActionResult>;
  setUserStatus: (id: string, status: "aktif" | "nonaktif") => Promise<ActionResult>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AppState>(() => loggedOutState(false));
  const [syncError, setSyncError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const stateRef = useRef(state);

  const commit = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const loadWorkspace = useCallback(
    async (userId: string): Promise<LoadWorkspaceResult> => {
      if (!supabaseConfigured) {
        return { ok: false, error: SUPABASE_SETUP_MESSAGE, signOut: true };
      }
      try {
        const profileRes = await supabase
          .from("users")
          .select("*")
          .eq("id", userId)
          .maybeSingle();
        if (profileRes.error) {
          return {
            ok: false,
            error: friendlySupabaseError(profileRes.error, "Gagal memuat profil."),
          };
        }
        const profile = profileRes.data as UserRow | null;
        if (!profile) {
          return { ok: false, error: "Akun belum terdaftar di data bisnis.", signOut: true };
        }
        if (profile.status !== "aktif" || !profile.business_id) {
          return {
            ok: false,
            error: "Akun Anda dinonaktifkan. Hubungi pemilik bisnis.",
            signOut: true,
          };
        }
        const businessId = profile.business_id;
        const [bizRes, usersRes, carsRes, customersRes, bookingsRes, paymentsRes] =
          await Promise.all([
            supabase.from("businesses").select("*").eq("id", businessId).maybeSingle(),
            supabase
              .from("users")
              .select("*")
              .eq("business_id", businessId)
              .order("created_at", { ascending: true }),
            supabase
              .from("cars")
              .select("*")
              .eq("business_id", businessId)
              .order("created_at", { ascending: true }),
            supabase
              .from("customers")
              .select("*")
              .eq("business_id", businessId)
              .order("created_at", { ascending: true }),
            supabase
              .from("bookings")
              .select("*")
              .eq("business_id", businessId)
              .order("created_at", { ascending: true }),
            supabase
              .from("payments")
              .select("*")
              .eq("business_id", businessId)
              .order("date", { ascending: true }),
          ]);

        const failed = [bizRes, usersRes, carsRes, customersRes, bookingsRes, paymentsRes].find(
          (res) => res.error,
        );
        if (failed?.error) {
          return {
            ok: false,
            error: friendlySupabaseError(failed.error, "Gagal memuat data bisnis."),
          };
        }
        if (!bizRes.data) {
          return { ok: false, error: "Data bisnis tidak ditemukan.", signOut: true };
        }

        const data: AppData = {
          businesses: [mapBusiness(bizRes.data as BusinessRow)],
          users: ((usersRes.data ?? []) as UserRow[]).map(mapUser),
          cars: ((carsRes.data ?? []) as CarRow[]).map(mapCar),
          customers: ((customersRes.data ?? []) as CustomerRow[]).map(mapCustomer),
          bookings: ((bookingsRes.data ?? []) as BookingRow[]).map(mapBooking),
          payments: ((paymentsRes.data ?? []) as PaymentRow[]).map(mapPayment),
        };
        const next: AppState = { hydrated: true, session: { userId }, data };
        stateRef.current = next;
        setState(next);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: isNetworkError(error)
            ? NETWORK_ERROR_MESSAGE
            : friendlySupabaseError(error, "Gagal memuat data bisnis."),
        };
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      if (!supabaseConfigured) {
        if (active) commit(loggedOutState(true));
        return;
      }
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData.session?.user.id ?? null;
        if (!active) return;
        if (!userId) {
          commit(loggedOutState(true));
        } else {
          const loaded = await loadWorkspace(userId);
          if (!active) return;
          if (!loaded.ok) {
            if (loaded.signOut) {
              await supabase.auth.signOut().catch(() => undefined);
              if (active) commit(loggedOutState(true));
            } else {
              const offline: AppState = {
                hydrated: true,
                session: { userId },
                data: emptyData(),
              };
              stateRef.current = offline;
              setState(offline);
              setSyncError(loaded.error);
            }
          } else {
            setSyncError(null);
          }
        }
      } catch (error) {
        if (!active) return;
        commit(loggedOutState(true));
        setSyncError(
          isNetworkError(error) ? NETWORK_ERROR_MESSAGE : "Gagal memuat sesi. Coba lagi.",
        );
      }
      if (!active) return;
      const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          commit(loggedOutState(true));
          setSyncError(null);
        }
      });
      unsubscribe = () => authSub.subscription.unsubscribe();
    };

    void init();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [commit, loadWorkspace]);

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
    () =>
      business ? state.data.customers.filter((c) => c.businessId === business.id) : [],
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

  const refresh = useCallback(async () => {
    const userId = stateRef.current.session.userId;
    if (!userId || !supabaseConfigured) return;
    setRefreshing(true);
    const loaded = await loadWorkspace(userId);
    if (!loaded.ok) {
      if (loaded.signOut) {
        await supabase.auth.signOut().catch(() => undefined);
        commit(loggedOutState(true));
        setSyncError(null);
      } else {
        setSyncError(loaded.error);
      }
    } else {
      setSyncError(null);
    }
    setRefreshing(false);
  }, [commit, loadWorkspace]);

  const runMutation = async <T,>(
    fn: () => Promise<RpcResult<T>>,
  ): Promise<ActionResult> => {
    if (!supabaseConfigured) return { ok: false, error: SUPABASE_SETUP_MESSAGE };
    const userId = stateRef.current.session.userId;
    if (!userId) return { ok: false, error: "Sesi tidak ditemukan." };
    const result = await fn();
    if (!result.ok) return { ok: false, error: result.error };
    const reloaded = await loadWorkspace(userId);
    if (!reloaded.ok) {
      if (reloaded.signOut) {
        await supabase.auth.signOut().catch(() => undefined);
        commit(loggedOutState(true));
      } else {
        setSyncError(reloaded.error);
      }
      return { ok: false, error: reloaded.error };
    }
    setSyncError(null);
    const id = typeof result.data === "string" ? result.data : undefined;
    return { ok: true, id };
  };

  // ---------- Auth ----------
  const login = async (identifier: string, password: string): Promise<ActionResult> => {
    if (!supabaseConfigured) return { ok: false, error: SUPABASE_SETUP_MESSAGE };
    const trimmed = identifier.trim();
    if (!trimmed) return { ok: false, error: "Email atau nomor HP wajib diisi." };
    if (!password) return { ok: false, error: "Kata sandi wajib diisi." };
    try {
      const resolved = await rpcCall<string | null>("resolve_login_email", {
        p_identifier: trimmed,
      });
      if (!resolved.ok) return { ok: false, error: resolved.error };
      const email = resolved.data;
      if (!email) {
        return { ok: false, error: "Email atau nomor HP belum terdaftar." };
      }
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError || !authData.user) {
        return { ok: false, error: friendlyAuthError(authError) };
      }
      const loaded = await loadWorkspace(authData.user.id);
      if (!loaded.ok) {
        if (loaded.signOut) {
          await supabase.auth.signOut().catch(() => undefined);
          commit(loggedOutState(true));
        }
        return { ok: false, error: loaded.error };
      }
      setSyncError(null);
      return { ok: true, id: authData.user.id };
    } catch (error) {
      return {
        ok: false,
        error: isNetworkError(error)
          ? NETWORK_ERROR_MESSAGE
          : friendlyAuthError(error),
      };
    }
  };

  const quickLogin = async (role: Role): Promise<ActionResult> => {
    const email = role === "owner" ? "budi@rentalbudi.id" : "dedi@rentalbudi.id";
    return login(email, DEMO_PASSWORD);
  };

  const logout = async () => {
    if (supabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Tetap bersihkan sesi lokal walau jaringan sedang bermasalah.
      }
    }
    commit(loggedOutState(true));
    setSyncError(null);
  };

  // ---------- Plan ----------
  const setPlan = (plan: PlanId): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("set_business_plan", { p_plan: plan }));

  const resetDemo = (mode: PlanId): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("reset_demo", { p_mode: mode }));

  // ---------- Profile & business ----------
  const updateProfile = (input: { name: string; email: string; phone: string }): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<null>("update_my_profile", {
        p_name: input.name,
        p_email: input.email,
        p_phone: input.phone,
      }),
    );

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<ActionResult> => {
    if (!supabaseConfigured) return { ok: false, error: SUPABASE_SETUP_MESSAGE };
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    if (!user) return { ok: false, error: "Sesi tidak ditemukan." };
    if (newPassword.length < 6) {
      return { ok: false, error: "Kata sandi baru minimal 6 karakter." };
    }
    if (newPassword === currentPassword) {
      return { ok: false, error: "Kata sandi baru harus berbeda dari yang lama." };
    }
    try {
      const verify = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verify.error) {
        if (isNetworkError(verify.error)) return { ok: false, error: NETWORK_ERROR_MESSAGE };
        if (verify.error.message.toLowerCase().includes("invalid login credentials")) {
          return { ok: false, error: "Kata sandi saat ini salah." };
        }
        return { ok: false, error: friendlyAuthError(verify.error) };
      }
      const updated = await supabase.auth.updateUser({ password: newPassword });
      if (updated.error) {
        return {
          ok: false,
          error: friendlySupabaseError(updated.error, "Gagal mengubah kata sandi."),
        };
      }
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: isNetworkError(error)
          ? NETWORK_ERROR_MESSAGE
          : friendlySupabaseError(error, "Gagal mengubah kata sandi."),
      };
    }
  };

  const updateBusiness: AppContextValue["updateBusiness"] = (patch) => {
    const prev = stateRef.current;
    const user = prev.data.users.find((u) => u.id === prev.session.userId);
    const biz = user?.businessId
      ? prev.data.businesses.find((b) => b.id === user.businessId)
      : null;
    if (!biz) return Promise.resolve({ ok: false, error: "Bisnis tidak ditemukan." });
    const has = (key: keyof typeof patch) => Object.prototype.hasOwnProperty.call(patch, key);
    return runMutation(() =>
      rpcCall<null>("update_business", {
        p_name: patch.name ?? biz.name,
        p_city: patch.city ?? biz.city,
        p_address: patch.address ?? biz.address,
        p_postal_code: has("postalCode") ? (patch.postalCode ?? null) : (biz.postalCode ?? null),
        p_whatsapp: patch.whatsapp ?? biz.whatsapp,
        p_email: patch.email ?? biz.email,
        p_logo_uri: has("logoUri") ? (patch.logoUri ?? null) : (biz.logoUri ?? null),
      }),
    );
  };

  // ---------- Fleet ----------
  const saveCar = (input: CarInput, id?: string): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<string>("save_car", {
        p_id: id ?? null,
        p_brand: input.brand,
        p_model: input.model,
        p_plate: input.plate,
        p_price_per_day: input.pricePerDay,
        p_status: input.status ?? null,
        p_photo_uri: input.photoUri ?? null,
        p_photo_key: input.photoKey ?? null,
      }),
    );

  const archiveCar = (id: string): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("archive_car", { p_id: id }));

  const restoreCar = (id: string): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("restore_car", { p_id: id }));

  const setCarStatus = (id: string, status: "tersedia" | "servis"): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("set_car_status", { p_id: id, p_status: status }));

  // ---------- Customers ----------
  const saveCustomer = (input: CustomerInput, id?: string): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<string>("save_customer", {
        p_id: id ?? null,
        p_name: input.name,
        p_phone: input.phone,
        p_address: input.address ?? null,
      }),
    );

  const toggleBlacklist = (id: string): Promise<ActionResult> =>
    runMutation(() => rpcCall<null>("toggle_blacklist", { p_id: id }));

  // ---------- Bookings ----------
  const createBooking = (input: CreateBookingInput): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<string>("create_booking", {
        p_car_id: input.carId,
        p_customer_id: input.customerId,
        p_start_at: input.startAt,
        p_end_at: input.endAt,
        p_notes: input.notes ?? null,
      }),
    );

  const addPayment = (input: PaymentInput): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<string>("add_payment", {
        p_booking_id: input.bookingId,
        p_amount: input.amount,
        p_method: input.method,
        p_date: input.date ?? null,
        p_note: input.note ?? null,
      }),
    );

  const cancelBooking = (id: string, reason: string): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<null>("cancel_booking", {
        p_id: id,
        p_reason: reason,
      }),
    );

  const checkoutBooking = (id: string, input: CheckoutInput): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<null>("checkout_booking", {
        p_id: id,
        p_odometer: input.odometer ?? null,
        p_fuel_percent: input.fuelPercent ?? null,
        p_notes: input.notes ?? null,
      }),
    );

  const checkinBooking = (id: string, input: CheckinInput): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<null>("checkin_booking", {
        p_id: id,
        p_odometer: input.odometer ?? null,
        p_fuel_percent: input.fuelPercent ?? null,
        p_notes: input.notes ?? null,
        p_extra_fee: input.extraFee,
      }),
    );

  // ---------- Team ----------
  const addEmployee = (input: EmployeeInput): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<string>("create_employee", {
        p_name: input.name,
        p_email: input.email,
        p_password: input.password,
      }),
    );

  const setUserStatus = (id: string, status: "aktif" | "nonaktif"): Promise<ActionResult> =>
    runMutation(() =>
      rpcCall<null>("set_user_status", {
        p_user_id: id,
        p_status: status,
      }),
    );

  const value: AppContextValue = {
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
    configError: supabaseConfigured ? null : SUPABASE_SETUP_MESSAGE,
    syncError,
    refreshing,
    refresh,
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
  };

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
