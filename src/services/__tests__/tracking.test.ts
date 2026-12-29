import type { Car } from "@/domain/types";

import { createDummyHistory, createDummyPositions } from "../tracking";

const makeCar = (overrides: Partial<Car> = {}): Car => ({
  id: "car-xpander",
  businessId: "biz",
  brand: "Mitsubishi",
  model: "Xpander",
  year: 2023,
  color: "Putih",
  plate: "B 1455 TYZ",
  transmission: "Matic",
  fuel: "Bensin",
  seats: 7,
  pricePerDay: 425000,
  deposit: 500000,
  status: "disewa",
  documents: {},
  location: {
    latitude: -6.2607,
    longitude: 106.8139,
    address: "Jl. Kemang Raya No. 18",
    updatedAt: new Date(2026, 11, 20, 9, 58).toISOString(),
    speedKph: 24,
    isOnline: true,
    signal: "kuat",
    engineOn: true,
    geofence: { name: "Area Kemang", radiusKm: 5 },
  },
  createdAt: new Date(2026, 10, 1).toISOString(),
  ...overrides,
});

describe("tracking service (local simulation)", () => {
  it("maps non-archived cars into tracking positions", () => {
    const cars = [
      makeCar(),
      makeCar({ id: "car-avanza", plate: "B 2210 KJU", status: "tersedia" }),
      makeCar({ id: "car-xenia", plate: "B 1234 ABC", status: "servis" }),
      makeCar({ id: "car-old", plate: "B 0000 OLD", status: "arsip" }),
    ];
    const positions = createDummyPositions(cars);
    expect(positions).toHaveLength(3);
    expect(positions[0]).toEqual({
      plate: "B 1455 TYZ",
      latitude: -6.2607,
      longitude: 106.8139,
      speedKph: 24,
      updatedAt: cars[0].location.updatedAt,
      online: true,
    });
    expect(positions.some((p) => p.plate === "B 0000 OLD")).toBe(false);
  });

  it("creates history ending at the current car position", () => {
    const car = makeCar();
    const now = new Date(2026, 11, 20, 10, 0);
    const points = createDummyHistory(car, 30, now);

    expect(points).toHaveLength(20);
    const last = points[points.length - 1];
    expect(last.latitude).toBe(car.location.latitude);
    expect(last.longitude).toBe(car.location.longitude);
    expect(last.address).toBe(car.location.address);
    expect(last.speedKph).toBe(car.location.speedKph);
    expect(last.recordedAt).toBe(now.toISOString());

    const first = points[0];
    const firstTime = new Date(first.recordedAt).getTime();
    const lastTime = new Date(last.recordedAt).getTime();
    expect(firstTime).toBeLessThan(lastTime);
    // Titik pertama berada sekitar `days` hari sebelum sekarang.
    const spanDays = (lastTime - firstTime) / (24 * 60 * 60 * 1000);
    expect(spanDays).toBeGreaterThan(29);
    expect(spanDays).toBeLessThanOrEqual(30);

    for (const point of points) {
      expect(Number.isFinite(point.latitude)).toBe(true);
      expect(Number.isFinite(point.longitude)).toBe(true);
      expect(point.speedKph).toBeGreaterThanOrEqual(0);
      expect(point.address.length).toBeGreaterThan(0);
      expect(Number.isNaN(new Date(point.recordedAt).getTime())).toBe(false);
    }
  });

  it("is deterministic for the same car and produces different paths for different cars", () => {
    const now = new Date(2026, 11, 20, 10, 0);
    const carA = makeCar();
    const carB = makeCar({ id: "car-innova", plate: "B 1777 RFS" });

    const a1 = createDummyHistory(carA, 14, now);
    const a2 = createDummyHistory(carA, 14, now);
    expect(a1).toEqual(a2);

    const b = createDummyHistory(carB, 14, now);
    expect(b.map((p) => p.latitude)).not.toEqual(a1.map((p) => p.latitude));
  });

  it("defaults to 30 days of history", () => {
    const now = new Date(2026, 11, 20, 10, 0);
    const car = makeCar();
    const points = createDummyHistory(car, undefined, now);
    const firstTime = new Date(points[0].recordedAt).getTime();
    const spanDays = (now.getTime() - firstTime) / (24 * 60 * 60 * 1000);
    expect(spanDays).toBeCloseTo(30, 1);
  });
});
