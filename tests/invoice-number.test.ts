import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const {
  initialsFor,
  invoiceNumberBase,
  pickInvoiceNumber,
} = require("../backend/src/utils/invoiceNumber.js");

describe("receipt number", () => {
  it("is FR, the date as YYMMDD, then the customer's initials", () => {
    expect(
      invoiceNumberBase({
        name: "James Hargreaves",
        email: "james.h@example.com",
        date: new Date("2026-05-08T12:00:00Z"),
      }),
    ).toBe("FR-260508-JH");
  });

  it("uses the UK date, not the server's UTC date", () => {
    // 23:30 UTC on 30 June is already 1 July in British Summer Time
    expect(
      invoiceNumberBase({
        name: "James Hargreaves",
        date: new Date("2026-06-30T23:30:00Z"),
      }),
    ).toBe("FR-260701-JH");
    // No offset in winter
    expect(
      invoiceNumberBase({
        name: "James Hargreaves",
        date: new Date("2026-12-15T23:30:00Z"),
      }),
    ).toBe("FR-261215-JH");
  });

  it("defaults to today and keeps the FR-YYMMDD-initials shape", () => {
    expect(invoiceNumberBase({ name: "James Hargreaves" })).toMatch(
      /^FR-\d{6}-JH$/,
    );
  });
});

describe("initials", () => {
  it("takes the first and last name, ignoring case and spacing", () => {
    expect(initialsFor("  james   hargreaves ")).toBe("JH");
    expect(initialsFor("James Edward Hargreaves")).toBe("JH");
  });

  it("copes with accents, apostrophes and hyphens", () => {
    expect(initialsFor("Zoë O'Brien")).toBe("ZO");
    expect(initialsFor("Jean-Luc Picard")).toBe("JP");
    expect(initialsFor("Émile Zola")).toBe("EZ");
  });

  it("uses the first two letters of a single name", () => {
    expect(initialsFor("james")).toBe("JA");
  });

  it("falls back to the email, then to XX, when the name has no letters", () => {
    expect(initialsFor("", "james.h@example.com")).toBe("JA");
    expect(initialsFor("李 雷", "lilei@example.com")).toBe("LI");
    expect(initialsFor(undefined, undefined)).toBe("XX");
    expect(initialsFor("123", "42@example.com")).toBe("XX");
  });
});

describe("same initials on the same day", () => {
  const base = "FR-260508-JH";

  it("keeps the plain number when it is free", () => {
    expect(pickInvoiceNumber(base, [])).toBe(base);
    expect(pickInvoiceNumber(base, ["FR-260508-JH-2"])).toBe(base);
  });

  it("adds -2, then -3, when it is taken", () => {
    expect(pickInvoiceNumber(base, [base])).toBe("FR-260508-JH-2");
    expect(pickInvoiceNumber(base, [base, "FR-260508-JH-2"])).toBe(
      "FR-260508-JH-3",
    );
  });
});
