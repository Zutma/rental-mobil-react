#!/usr/bin/env node
/**
 * Mock Tracking API untuk RentalKu (demo lokal, tanpa dependensi).
 *
 * Meniru kontrak `TrackingProvider` di `src/services/tracking.ts`:
 *   GET /positions                    -> TrackingPosition[]
 *   GET /history?carId=<id>&days=<n>  -> { carId, days, points: TrackingHistoryPoint[] }
 *   GET /health                       -> { ok: true, ... }
 *
 * Jalankan:  node server/index.mjs        (default port 4000)
 * Lalu set:  EXPO_PUBLIC_TRACKING_API_URL=http://localhost:4000
 *
 * Catatan: data mobil mengikuti seed "Rental Budi". Bila API tidak aktif,
 * aplikasi otomatis kembali memakai simulasi lokal di perangkat.
 */
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Data dasar armada, disamakan dengan pelat di `src/data/seed.ts`. */
export const VEHICLES = [
  {
    id: "car-xpander",
    plate: "B 1455 TYZ",
    latitude: -6.2607,
    longitude: 106.8139,
    address: "Jl. Kemang Raya No. 18, Mampang Prapatan",
    engineOn: true,
    online: true,
  },
  {
    id: "car-avanza",
    plate: "B 2210 KJU",
    latitude: -6.2923,
    longitude: 106.7935,
    address: "Jl. Fatmawati Raya, Cilandak",
    engineOn: false,
    online: true,
  },
  {
    id: "car-brio",
    plate: "B 8891 WQA",
    latitude: -6.2445,
    longitude: 106.7982,
    address: "Jl. Sultan Hasanudin, Melawai, Kebayoran Baru",
    engineOn: false,
    online: true,
  },
  {
    id: "car-innova",
    plate: "B 1777 RFS",
    latitude: -6.285,
    longitude: 106.81,
    address: "Jl. TB Simatupang, Cilandak Timur",
    engineOn: true,
    online: true,
  },
  {
    id: "car-xenia",
    plate: "B 1234 ABC",
    latitude: -6.277,
    longitude: 106.806,
    address: "Bengkel Mitra, Jl. Ampera Raya, Cilandak Timur",
    engineOn: false,
    online: false,
  },
];

const WAYPOINTS = [
  "Jl. Kemang Raya",
  "Jl. Ampera Raya",
  "Jl. TB Simatupang",
  "Jl. Fatmawati Raya",
  "Jl. Antasari",
  "Jl. Cipete Raya",
  "Jl. RS Fatmawati",
  "Dalam perjalanan",
];

const hashString = (value) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  return hash;
};

const round6 = (value) => Number(value.toFixed(6));

/** Posisi live semu: mobil yang menyala bergerak pelan mengelilingi titik dasarnya. */
export function buildPositions(now = new Date()) {
  const t = now.getTime() / 1000;
  return VEHICLES.map((vehicle, index) => {
    if (!vehicle.online) {
      return {
        plate: vehicle.plate,
        latitude: vehicle.latitude,
        longitude: vehicle.longitude,
        speedKph: 0,
        updatedAt: new Date(now.getTime() - 180 * 60000).toISOString(),
        online: false,
      };
    }
    const phase = index * 1.7;
    const drift = vehicle.engineOn ? 1 : 0;
    const latitude = vehicle.latitude + drift * 0.0045 * Math.sin(t / 45 + phase);
    const longitude = vehicle.longitude + drift * 0.006 * Math.cos(t / 55 + phase * 0.8);
    const speedKph = vehicle.engineOn
      ? Math.max(6, Math.round(22 + 14 * Math.sin(t / 18 + phase)))
      : 0;
    return {
      plate: vehicle.plate,
      latitude: round6(latitude),
      longitude: round6(longitude),
      speedKph,
      updatedAt: new Date(now.getTime() - (vehicle.engineOn ? 3000 : 4 * 60000)).toISOString(),
      online: true,
    };
  });
}

/** Riwayat perjalanan semu sepanjang `days` hari terakhir, berakhir di posisi sekarang. */
export function buildHistory(vehicle, days = 30, now = new Date()) {
  const safeDays = Math.min(90, Math.max(1, Number.isFinite(days) ? Math.floor(days) : 30));
  const count = 24;
  const seed = hashString(`${vehicle.id}-${vehicle.plate}`);
  const current = buildPositions(now).find((p) => p.plate === vehicle.plate);
  const endLat = current?.latitude ?? vehicle.latitude;
  const endLng = current?.longitude ?? vehicle.longitude;

  return Array.from({ length: count }, (_, index) => {
    const progress = index / (count - 1);
    const angle = seed * 0.13 + index * 0.72;
    const spreadLat = 0.016 * Math.sin(progress * Math.PI);
    const spreadLng = 0.026 * Math.sin(progress * Math.PI);
    const latitude =
      endLat + Math.sin(angle) * spreadLat - (1 - progress) * 0.007;
    const longitude =
      endLng + Math.cos(angle * 0.8) * spreadLng - (1 - progress) * 0.008;
    const last = index === count - 1;
    return {
      latitude: round6(latitude),
      longitude: round6(longitude),
      speedKph: last
        ? (current?.speedKph ?? 0)
        : Math.round(10 + 38 * Math.abs(Math.sin(seed + index * 1.4))),
      recordedAt: last
        ? (current?.updatedAt ?? now.toISOString())
        : new Date(now.getTime() - (1 - progress) * safeDays * DAY_MS).toISOString(),
      address: last
        ? vehicle.address
        : WAYPOINTS[(index + seed) % WAYPOINTS.length],
    };
  });
}

const sendJson = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
  });
  res.end(body);
};

export function createMockTrackingServer() {
  return createServer((req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      res.end();
      return;
    }
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed. Gunakan GET." });
      return;
    }

    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/health") {
      sendJson(res, 200, {
        ok: true,
        service: "rentalku-mock-tracking",
        vehicles: VEHICLES.length,
        time: new Date().toISOString(),
      });
      return;
    }
    if (url.pathname === "/positions") {
      sendJson(res, 200, buildPositions(new Date()));
      return;
    }
    if (url.pathname === "/history") {
      const carId = url.searchParams.get("carId") ?? "";
      const daysParam = Number(url.searchParams.get("days") ?? "30");
      const vehicle = VEHICLES.find((v) => v.id === carId) ?? VEHICLES.find((v) => v.plate === carId);
      if (!vehicle) {
        sendJson(res, 404, {
          error: "Mobil tidak ditemukan.",
          hint: `carId yang tersedia: ${VEHICLES.map((v) => v.id).join(", ")}`,
        });
        return;
      }
      const days = Number.isFinite(daysParam) ? Math.min(90, Math.max(1, Math.floor(daysParam))) : 30;
      sendJson(res, 200, {
        carId: vehicle.id,
        plate: vehicle.plate,
        days,
        points: buildHistory(vehicle, days, new Date()),
      });
      return;
    }
    sendJson(res, 404, {
      error: "Endpoint tidak ditemukan.",
      endpoints: ["GET /positions", "GET /history?carId=&days=", "GET /health"],
    });
  });
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const port = Number(process.env.PORT ?? 4000);
  const host = process.env.HOST ?? "0.0.0.0";
  const server = createMockTrackingServer();
  server.listen(port, host, () => {
    console.log(`RentalKu Mock Tracking API aktif di http://localhost:${port}`);
    console.log("  GET /positions");
    console.log("  GET /history?carId=car-xpander&days=30");
    console.log("  GET /health");
    console.log(`Set EXPO_PUBLIC_TRACKING_API_URL=http://localhost:${port} saat menjalankan Expo.`);
  });
}
