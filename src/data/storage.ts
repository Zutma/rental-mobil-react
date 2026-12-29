import AsyncStorage from "@react-native-async-storage/async-storage";

import type { AppData, AppState } from "@/domain/types";

import { createSeedData } from "./seed";

const STORAGE_KEY = "@rentalku/state/v1";

export const emptyData = (): AppData => ({
  businesses: [],
  users: [],
  invites: [],
  cars: [],
  customers: [],
  bookings: [],
  payments: [],
});

export function createInitialState(now: Date = new Date()): AppState {
  return {
    hydrated: true,
    onboardingSeen: false,
    session: { userId: null },
    data: createSeedData(now),
  };
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const data = parsed.data as Partial<AppData> | undefined;
    if (
      !data ||
      !Array.isArray(data.businesses) ||
      !Array.isArray(data.users) ||
      !Array.isArray(data.cars) ||
      !Array.isArray(data.customers) ||
      !Array.isArray(data.bookings) ||
      !Array.isArray(data.payments) ||
      !Array.isArray(data.invites)
    ) {
      return createInitialState();
    }
    return {
      hydrated: true,
      onboardingSeen: Boolean(parsed.onboardingSeen),
      session: {
        userId:
          typeof parsed.session?.userId === "string"
            ? parsed.session.userId
            : null,
      },
      data: data as AppData,
    };
  } catch {
    return createInitialState();
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    const snapshot: AppState = {
      hydrated: true,
      onboardingSeen: state.onboardingSeen,
      session: state.session,
      data: state.data,
    };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Local-first: penyimpanan gagal tidak boleh menghentikan aplikasi.
  }
}
