import type { Car, TrackingPosition } from "@/domain/types";

export interface TrackingHistoryPoint {
  latitude: number;
  longitude: number;
  speedKph: number;
  recordedAt: string;
  address: string;
}

export interface TrackingSnapshot {
  positions: TrackingPosition[];
  source: "local" | "api";
}

export interface TrackingProvider {
  name: string;
  getPositions: (cars: Car[]) => Promise<TrackingSnapshot>;
  getHistory: (car: Car, days?: number) => Promise<{ points: TrackingHistoryPoint[]; source: "local" | "api" }>;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const API_URL = (process.env.EXPO_PUBLIC_TRACKING_API_URL ?? "").replace(/\/$/, "");

const hashString = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  return hash;
};

export const createDummyPositions = (cars: Car[]): TrackingPosition[] =>
  cars
    .filter((c) => c.status !== "arsip")
    .map((car) => ({
      plate: car.plate,
      latitude: car.location.latitude,
      longitude: car.location.longitude,
      speedKph: car.location.speedKph,
      updatedAt: car.location.updatedAt,
      online: car.location.isOnline,
    }));

export const createDummyHistory = (
  car: Car,
  days = 30,
  now: Date = new Date(),
): TrackingHistoryPoint[] => {
  const count = 20;
  const seed = hashString(`${car.id}-${car.plate}`);
  const baseLat = car.location.latitude;
  const baseLng = car.location.longitude;

  return Array.from({ length: count }, (_, index) => {
    const progress = index / (count - 1);
    const angle = seed * 0.17 + index * 0.85;
    const radiusLat = 0.018 * Math.sin(progress * Math.PI);
    const radiusLng = 0.03 * Math.sin(progress * Math.PI);
    const latitude = baseLat + Math.sin(angle) * radiusLat + (progress - 1) * 0.006;
    const longitude = baseLng + Math.cos(angle * 0.8) * radiusLng + (progress - 1) * 0.007;
    const recordedAt =
      index === count - 1
        ? now.toISOString()
        : new Date(now.getTime() - (1 - progress) * days * DAY_MS).toISOString();
    return {
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      speedKph:
        index === count - 1
          ? car.location.speedKph
          : Math.round(8 + 34 * Math.abs(Math.sin(seed + index * 1.7))),
      recordedAt,
      address:
        index === count - 1
          ? car.location.address
          : index % 4 === 0
            ? "Area Jakarta Selatan"
            : index % 4 === 1
              ? "Jalan TB Simatupang"
              : index % 4 === 2
                ? "Jalan Fatmawati"
                : "Dalam perjalanan",
    };
  });
};

const fetchJson = async <T,>(url: string, timeoutMs = 2500): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
};

const localProvider: TrackingProvider = {
  name: "Simulasi lokal",
  getPositions: async (cars) => ({ positions: createDummyPositions(cars), source: "local" }),
  getHistory: async (car, days = 30) => ({
    points: createDummyHistory(car, days),
    source: "local",
  }),
};

const apiProvider: TrackingProvider = {
  name: "Mock Tracking API",
  getPositions: async (cars) => {
    const dummy = createDummyPositions(cars);
    try {
      const remote = await fetchJson<TrackingPosition[]>(`${API_URL}/positions`);
      if (!Array.isArray(remote)) throw new Error("Format respons tidak valid");
      const byPlate = new Map(remote.map((p) => [p.plate, p]));
      return {
        positions: dummy.map((d) => byPlate.get(d.plate) ?? d),
        source: "api",
      };
    } catch {
      return { positions: dummy, source: "local" };
    }
  },
  getHistory: async (car, days = 30) => {
    try {
      const remote = await fetchJson<{ points?: TrackingHistoryPoint[] }>(
        `${API_URL}/history?carId=${encodeURIComponent(car.id)}&days=${days}`,
      );
      if (!Array.isArray(remote.points) || remote.points.length === 0) {
        throw new Error("Riwayat kosong");
      }
      return { points: remote.points, source: "api" };
    } catch {
      return { points: createDummyHistory(car, days), source: "local" };
    }
  },
};

/**
 * Provider pelacakan. Bila EXPO_PUBLIC_TRACKING_API_URL diatur, aplikasi mencoba
 * mock API (server/index.mjs) dan otomatis kembali ke data simulasi lokal bila gagal.
 */
export const trackingProvider: TrackingProvider = API_URL ? apiProvider : localProvider;

export const isTrackingApiConfigured = Boolean(API_URL);
