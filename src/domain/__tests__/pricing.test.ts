import { billableDays, quoteBooking } from "../pricing";

describe("pricing", () => {
  it("counts rental days from start to end", () => {
    const start = new Date(2026, 11, 12, 9, 0);
    const end = new Date(2026, 11, 15, 9, 0);
    expect(billableDays(start, end)).toBe(3);
    expect(billableDays(end, start)).toBe(1);
  });

  it("quotes days times daily price", () => {
    const q = quoteBooking({
      pricePerDay: 425000,
      startAt: new Date(2026, 11, 12, 9, 0),
      endAt: new Date(2026, 11, 15, 9, 0),
    });
    expect(q.days).toBe(3);
    expect(q.rentalSubtotal).toBe(1275000);
    expect(q.totalBill).toBe(1275000);
  });
});
