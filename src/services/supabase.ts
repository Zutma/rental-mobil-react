import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const SUPABASE_SETUP_MESSAGE =
  "Supabase belum dikonfigurasi. Salin .env.example menjadi .env, isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY, lalu jalankan ulang aplikasi.";

export const NETWORK_ERROR_MESSAGE =
  "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.";

// AsyncStorage web mengakses `window.localStorage` tanpa penjaga SSR,
// jadi sediakan adapter yang aman saat render server (Node) untuk ekspor web.
const memoryStore = new Map<string, string>();

const authStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return memoryStore.get(key) ?? null;
      return window.localStorage.getItem(key);
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") {
        memoryStore.set(key, value);
        return;
      }
      window.localStorage.setItem(key, value);
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") {
        memoryStore.delete(key);
        return;
      }
      window.localStorage.removeItem(key);
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

export const supabase = createClient(
  supabaseConfigured ? supabaseUrl : "https://placeholder.supabase.co",
  supabaseConfigured ? supabaseAnonKey : "placeholder-anon-key",
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

if (supabaseConfigured && Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

export interface SupabaseErrorLike {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
}

const NETWORK_HINTS = [
  "failed to fetch",
  "network request failed",
  "fetch failed",
  "networkerror",
  "load failed",
  "timeout",
];

export function isNetworkError(error: unknown): boolean {
  const message = (
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : ((error as SupabaseErrorLike | null)?.message ?? "")
  ).toLowerCase();
  return NETWORK_HINTS.some((hint) => message.includes(hint));
}

export function friendlySupabaseError(
  error: unknown,
  fallback = "Terjadi kesalahan. Coba lagi.",
): string {
  if (!error) return fallback;
  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : ((error as SupabaseErrorLike).message ?? "");
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as SupabaseErrorLike).code ?? "")
      : "";

  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE;
  if (code === "42P01" || code === "PGRST202" || code === "PGRST205") {
    return "Database Supabase belum disiapkan. Jalankan supabase/schema.sql dan supabase/seed.sql di SQL Editor Supabase.";
  }
  // Pesan RAISE EXCEPTION dari fungsi RPC kami sudah berbahasa Indonesia.
  if (code === "P0001" && message) return message;
  if (code === "23505") return "Data sudah terdaftar.";
  if (message && /[a-zA-Z]/.test(message)) {
    // Pesan dari fungsi RPC kita sudah berbahasa Indonesia.
    if (
      /tidak|gagal|wajib|harus|tidak ditemukan|tidak tersedia|hanya|sudah|belum|melebihi|batas|paket|akun|email|nomor|kata sandi|mobil|pelanggan|booking|pembayaran|tagihan|sesi|pemilik|karyawan/i.test(
        message,
      )
    ) {
      return message;
    }
  }
  return fallback;
}

const AUTH_ERROR_MAP: Record<string, string> = {
  "invalid login credentials": "Kata sandi tidak sesuai.",
  "email not confirmed": "Email belum dikonfirmasi.",
  "user already registered": "Email sudah dipakai akun lain.",
  "password should be at least 6 characters": "Kata sandi minimal 6 karakter.",
  "rate limit exceeded": "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
};

export function friendlyAuthError(error: unknown): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE;
  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : ((error as SupabaseErrorLike | null)?.message ?? "");
  const mapped = AUTH_ERROR_MAP[message.toLowerCase()];
  if (mapped) return mapped;
  return message || "Gagal masuk. Coba lagi.";
}
