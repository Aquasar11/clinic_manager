import { describe, it, expect } from "vitest";
import { toShamsi, parseShamsi, isValidShamsi, monthPrefix, shamsiMonthName, lastNMonths, formatToman } from "./dates";

describe("toShamsi", () => {
  it("converts a known Gregorian date to Shamsi", () => {
    // 2024-03-20 is Nowruz = 1403/01/01
    const result = toShamsi(new Date(2024, 2, 20));
    expect(result).toBe("1403/01/01");
  });

  it("converts Nowruz 2025 (1404/01/01)", () => {
    // Nowruz 2025 = March 21, 2025
    const result = toShamsi(new Date(2025, 2, 21));
    expect(result).toBe("1404/01/01");
  });
});

describe("parseShamsi", () => {
  it("parses a valid date string", () => {
    const r = parseShamsi("1404/01/15");
    expect(r).toEqual({ jy: 1404, jm: 1, jd: 15 });
  });

  it("returns null for wrong format", () => {
    expect(parseShamsi("1404-01-15")).toBeNull();
    expect(parseShamsi("14040115")).toBeNull();
    expect(parseShamsi("")).toBeNull();
  });

  it("returns null for out-of-range month", () => {
    expect(parseShamsi("1404/13/01")).toBeNull();
  });

  it("returns null for out-of-range day", () => {
    expect(parseShamsi("1404/01/32")).toBeNull();
  });
});

describe("isValidShamsi", () => {
  it("returns true for valid dates", () => {
    expect(isValidShamsi("1404/01/01")).toBe(true);
    expect(isValidShamsi("1403/12/30")).toBe(true);
  });

  it("returns false for invalid dates", () => {
    expect(isValidShamsi("1404/13/01")).toBe(false);
    expect(isValidShamsi("bad-date")).toBe(false);
    expect(isValidShamsi("")).toBe(false);
  });
});

describe("monthPrefix", () => {
  it("extracts YYYY/MM from a full date string", () => {
    expect(monthPrefix("1404/01/15")).toBe("1404/01");
  });
});

describe("shamsiMonthName", () => {
  it("returns correct month names", () => {
    expect(shamsiMonthName(1)).toBe("Farvardin");
    expect(shamsiMonthName(12)).toBe("Esfand");
  });
});

describe("formatToman", () => {
  it("formats numbers with commas and T suffix", () => {
    expect(formatToman(1000000)).toBe("1,000,000 T");
    expect(formatToman(0)).toBe("0 T");
  });
});

describe("lastNMonths", () => {
  it("returns N month prefixes", () => {
    const months = lastNMonths(3);
    expect(months).toHaveLength(3);
    // Each should match YYYY/MM format
    months.forEach((m) => {
      expect(m).toMatch(/^\d{4}\/\d{2}$/);
    });
  });
});
