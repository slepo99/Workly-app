import { describe, it, expect, afterEach, vi } from "vitest";
import {
  formatDate,
  formatDateLong,
  formatDateShort,
  formatTime,
  isDateExpired,
  formatDateRange,
} from "~/utils/date";

// Newer Node versions put a special non-breaking space before AM/PM.
// Turning every kind of space into a normal one keeps the tests stable.
function normalizeSpaces(text: string) {
  return text.replace(/\s+/g, " ");
}

// IMPORTANT: dates here are created with new Date(year, monthIndex, day, hour, minute),
// which means LOCAL time. The functions under test also read local time,
// so the tests give the same result in any time zone.
// (A string like "2026-01-05T23:30:00Z" would show a different day in other time zones.)

describe("formatDate", () => {
  it("formats a Date as YYYY/MM/DD", () => {
    expect(formatDate(new Date(2026, 0, 5, 10, 30))).toBe("2026/01/05");
  });

  it("adds a leading zero to month and day", () => {
    expect(formatDate(new Date(2026, 2, 9))).toBe("2026/03/09");
  });

  it("does not add a leading zero to two-digit month and day", () => {
    expect(formatDate(new Date(2026, 10, 25))).toBe("2026/11/25");
  });

  it("accepts a string without a time zone", () => {
    expect(formatDate("2026-01-05T10:30:00")).toBe("2026/01/05");
  });

  it("accepts an ISO string produced from a local date", () => {
    const iso = new Date(2026, 0, 5, 12, 0).toISOString();

    expect(formatDate(iso)).toBe("2026/01/05");
  });

  it.each([null, undefined, ""])("returns an empty string for %s", (value) => {
    expect(formatDate(value)).toBe("");
  });

  it("returns an empty string for text that is not a date", () => {
    expect(formatDate("not-a-date")).toBe("");
  });
});

describe("formatDateLong", () => {
  it("includes weekday, full month name, day and year", () => {
    expect(formatDateLong(new Date(2026, 0, 5))).toBe(
      "Monday, January 5, 2026",
    );
  });

  it("accepts a string without a time zone", () => {
    expect(formatDateLong("2026-12-25T10:00:00")).toBe(
      "Friday, December 25, 2026",
    );
  });
});

describe("formatDateShort", () => {
  it("formats a date as short month, day and year", () => {
    expect(formatDateShort(new Date(2026, 0, 5))).toBe("Jan 5, 2026");
  });

  it.each([null, undefined, ""])("returns an empty string for %s", (value) => {
    expect(formatDateShort(value)).toBe("");
  });

  it("returns an empty string for text that is not a date", () => {
    expect(formatDateShort("not-a-date")).toBe("");
  });
});

describe("formatTime", () => {
  it("formats the time in 24-hour format", () => {
    expect(formatTime("2026-01-05T14:05:00")).toBe("14:05");
  });

  it("shows midnight as 00:00", () => {
    expect(formatTime("2026-01-05T00:00:00")).toBe("00:00");
  });

  it("adds a leading zero to hours and minutes", () => {
    expect(formatTime("2026-01-05T07:09:00")).toBe("07:09");
  });
});

describe("isDateExpired", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function setToday() {
    // Only Date is replaced, timers keep working as usual
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 0, 10, 12, 0));
  }

  it("returns true for a date in the past", () => {
    setToday();

    expect(isDateExpired(new Date(2026, 0, 9, 12, 0).toISOString())).toBe(true);
  });

  it("returns false for a date in the future", () => {
    setToday();

    expect(isDateExpired(new Date(2026, 0, 11, 12, 0).toISOString())).toBe(
      false,
    );
  });

  it("returns true one second after the deadline", () => {
    setToday();

    expect(isDateExpired(new Date(2026, 0, 10, 11, 59, 59).toISOString())).toBe(
      true,
    );
  });

  it("returns false one second before the deadline", () => {
    setToday();

    expect(isDateExpired(new Date(2026, 0, 10, 12, 0, 1).toISOString())).toBe(
      false,
    );
  });
});

describe("formatDateRange", () => {
  it("shows the date once when the range is within one day", () => {
    const result = formatDateRange(
      new Date(2026, 0, 5, 10, 0).toISOString(),
      new Date(2026, 0, 5, 11, 30).toISOString(),
    );

    expect(normalizeSpaces(result)).toBe("Mon, Jan 5, 10:00 AM - 11:30 AM");
  });

  it("shows both dates when the range covers two days", () => {
    const result = formatDateRange(
      new Date(2026, 0, 5, 22, 0).toISOString(),
      new Date(2026, 0, 6, 1, 0).toISOString(),
    );

    expect(normalizeSpaces(result)).toBe(
      "Mon, Jan 5, 10:00 PM - Tue, Jan 6, 1:00 AM",
    );
  });

  it("treats the same day in different years as two different days", () => {
    const result = normalizeSpaces(
      formatDateRange(
        new Date(2025, 2, 5, 10, 0).toISOString(),
        new Date(2026, 2, 5, 10, 0).toISOString(),
      ),
    );

    expect(result).toContain("Wed, Mar 5");
    expect(result).toContain("Thu, Mar 5");
  });

  it("treats the same day in different months as two different days", () => {
    const result = normalizeSpaces(
      formatDateRange(
        new Date(2026, 0, 31, 10, 0).toISOString(),
        new Date(2026, 1, 1, 10, 0).toISOString(),
      ),
    );

    expect(result).toBe("Sat, Jan 31, 10:00 AM - Sun, Feb 1, 10:00 AM");
  });
});
