import {
  formatDateShort,
  formatPhone,
  formatRupiah,
  formatTime,
  initials,
  relativeTime,
} from "../format";

describe("format", () => {
  it("formats rupiah without space and with dot thousand separators", () => {
    expect(formatRupiah(1375000)).toBe("Rp1.375.000");
    expect(formatRupiah(0)).toBe("Rp0");
  });

  it("formats Indonesian short dates and WIB time", () => {
    const date = new Date(2026, 11, 12, 9, 0);
    expect(formatDateShort(date)).toBe("12 Des 2026");
    expect(formatTime(date)).toBe("09.00 WIB");
  });

  it("formats phone numbers and initials", () => {
    expect(formatPhone("081388214400")).toBe("0813-8821-4400");
    expect(initials("Reza Mahendra")).toBe("RM");
    expect(initials("Budi")).toBe("B");
  });

  it("describes relative time in Indonesian", () => {
    const now = new Date(2026, 11, 12, 10, 0);
    expect(relativeTime(new Date(2026, 11, 12, 9, 59), now)).toBe("1 mnt lalu");
    expect(relativeTime(new Date(2026, 11, 12, 9, 55), now)).toBe("5 mnt lalu");
    expect(relativeTime(new Date(2026, 11, 12, 8, 0), now)).toBe("2 jam lalu");
  });
});
