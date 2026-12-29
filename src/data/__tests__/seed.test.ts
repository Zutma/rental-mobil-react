import { DEMO_PASSWORD } from "@/domain/constants";
import { countActiveCars, getEffectivePlan, seatsUsed } from "@/domain/plan";
import { bookingTotals } from "@/domain/booking";

import {
  createSeedData,
  DEMO_BUSINESS_ID,
  DEMO_EMPLOYEE_ID,
  DEMO_INVITE_CODE,
  DEMO_OWNER_ID,
} from "../seed";

const fixedNow = () => new Date(2026, 11, 20, 10, 0, 0);

describe("seed data Rental Budi", () => {
  it("creates the demo business on Pro Trial with three users and one pending invite", () => {
    const now = fixedNow();
    const data = createSeedData(now);

    expect(data.businesses).toHaveLength(1);
    const business = data.businesses[0];
    expect(business).toMatchObject({
      id: DEMO_BUSINESS_ID,
      name: "Rental Budi",
      plan: "trial",
      logoInitials: "RB",
    });
    expect(getEffectivePlan(business.plan, business.trialEndsAt, now)).toBe("trial");
    expect(business.brands.length).toBeGreaterThan(0);

    expect(data.users.map((u) => u.id)).toEqual([DEMO_OWNER_ID, DEMO_EMPLOYEE_ID, "u-rina"]);
    expect(data.users.filter((u) => u.role === "owner")).toHaveLength(1);
    expect(data.users.every((u) => u.password === DEMO_PASSWORD)).toBe(true);
    expect(data.users.every((u) => u.status === "aktif" && u.businessId === DEMO_BUSINESS_ID)).toBe(
      true,
    );

    expect(data.invites).toHaveLength(1);
    expect(data.invites[0]).toMatchObject({
      code: DEMO_INVITE_CODE,
      status: "pending",
      role: "employee",
    });
    // 3 pengguna aktif + 1 undangan tertunda = 4 kursi terpakai (batas Pro: 5).
    expect(seatsUsed(data.users, data.invites, now)).toBe(4);
  });

  it("seeds five cars, eight customers, nine bookings, and seventeen payments", () => {
    const data = createSeedData(fixedNow());
    expect(data.cars).toHaveLength(5);
    expect(countActiveCars(data.cars)).toBe(5);
    expect(data.cars.map((c) => c.status).sort()).toEqual([
      "disewa",
      "disewa",
      "servis",
      "tersedia",
      "tersedia",
    ]);
    expect(new Set(data.cars.map((c) => c.plate)).size).toBe(5);

    expect(data.customers).toHaveLength(8);
    expect(data.customers.filter((c) => c.isBlacklisted).map((c) => c.name)).toEqual([
      "Tono Wijaya",
    ]);

    expect(data.bookings).toHaveLength(9);
    expect(data.bookings.map((b) => b.status).sort()).toEqual([
      "akan_datang",
      "akan_datang",
      "akan_datang",
      "batal",
      "menunggu_bayar",
      "sedang_berjalan",
      "sedang_berjalan",
      "selesai",
      "selesai",
    ]);
    expect(new Set(data.bookings.map((b) => b.code)).size).toBe(9);

    expect(data.payments).toHaveLength(17);
    const bookingIds = new Set(data.bookings.map((b) => b.id));
    const carIds = new Set(data.cars.map((c) => c.id));
    const customerIds = new Set(data.customers.map((c) => c.id));
    for (const booking of data.bookings) {
      expect(carIds.has(booking.carId)).toBe(true);
      expect(customerIds.has(booking.customerId)).toBe(true);
      expect(booking.businessId).toBe(DEMO_BUSINESS_ID);
    }
    for (const payment of data.payments) {
      expect(payment.bookingId && bookingIds.has(payment.bookingId)).toBe(true);
    }
  });

  it("keeps booking dates relative to now and a consistent running booking state", () => {
    const now = fixedNow();
    const data = createSeedData(now);

    const running = data.bookings.filter((b) => b.status === "sedang_berjalan");
    expect(running).toHaveLength(2);
    for (const booking of running) {
      expect(new Date(booking.startAt).getTime()).toBeLessThan(now.getTime());
      expect(new Date(booking.endAt).getTime()).toBeGreaterThan(now.getTime());
      expect(booking.checkout).toBeDefined();
      expect(booking.checkin).toBeUndefined();
    }

    // Booking selesai bk-006: deposit 500.000 dipakai 265.000, dikembalikan 235.000.
    const finished = data.bookings.find((b) => b.id === "bk-006")!;
    expect(finished.checkin).toMatchObject({
      depositHeld: 500000,
      depositUsed: 265000,
      depositReturned: 235000,
      totalAdditional: 265000,
    });
    const totals = bookingTotals(finished, data.payments);
    expect(totals.remaining).toBe(0);
    expect(totals.depositUsed).toBe(265000);

    // Booking batal bk-008 memiliki DP dan refund dengan nilai sama.
    const cancelled = data.bookings.find((b) => b.id === "bk-008")!;
    expect(cancelled.status).toBe("batal");
    expect(cancelled.cancelledAt).toBeDefined();
    const cancelledTotals = bookingTotals(cancelled, data.payments);
    expect(cancelledTotals.billPaid).toBe(0);
    expect(cancelledTotals.refunds).toBe(550000);
  });

  it("creates fresh dates each time it is called with a later now", () => {
    const first = createSeedData(new Date(2026, 11, 20, 10, 0));
    const second = createSeedData(new Date(2027, 0, 10, 10, 0));
    const firstBooking = first.bookings[0];
    const secondBooking = second.bookings[0];
    expect(new Date(secondBooking.startAt).getTime()).toBeGreaterThan(
      new Date(firstBooking.startAt).getTime(),
    );
  });
});
