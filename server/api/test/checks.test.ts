import { describe, expect, it } from "vitest";
import { checkBill, maskName, type BillReading } from "../src/domain/checks.js";

const today = new Date("2026-11-28T09:00:00Z");
const bill: BillReading = {
  facilityName: "Uhai Community Hospital",
  invoiceNumber: "UCH-2026-018442",
  invoiceDate: "2026-11-26",
  patientName: "Joseph Kamau",
  currency: "KES",
  total: 382450,
  lineItems: [
    { description: "Theatre and surgery", amount: 168500 },
    { description: "Ward, 5 nights", amount: 96000 },
    { description: "Pharmacy", amount: 61250 },
    { description: "Laboratory", amount: 56700 },
  ],
};

describe("maskName", () => {
  it("keeps only each name's first letter", () => {
    expect(maskName("Joseph Kamau")).toBe("J*** K***");
    expect(maskName("  wanjiku  ")).toBe("W***");
    expect(maskName("")).toBe("");
  });
});

describe("checkBill", () => {
  it("passes a consistent, recent bill with no red flags, and masks the patient", () => {
    const r = checkBill(bill, { today });
    expect(r.redFlags).toEqual([]);
    expect(r.bill.patientName).toBe("J*** K***");
  });

  it("flags line items that don't add up to the total", () => {
    const r = checkBill({ ...bill, total: 392450 }, { today });
    expect(r.redFlags).toContain("Line items add up to KSh 382,450, not the KSh 392,450 total");
  });

  it("flags missing invoice number, date or hospital", () => {
    const r = checkBill({ ...bill, invoiceNumber: "", invoiceDate: "", facilityName: " " }, { today });
    expect(r.redFlags).toEqual(expect.arrayContaining(["No invoice number", "No invoice date", "No hospital name"]));
  });

  it("flags a date in the future, or more than 90 days old", () => {
    expect(checkBill({ ...bill, invoiceDate: "2026-12-02" }, { today }).redFlags).toContain("The invoice is dated in the future");
    expect(checkBill({ ...bill, invoiceDate: "2026-08-01" }, { today }).redFlags).toContain("The invoice is more than 90 days old");
    expect(checkBill({ ...bill, invoiceDate: "2026-08-31" }, { today }).redFlags).toEqual([]); // 89 days
  });

  it("flags a hospital name that doesn't match the registry entry the family picked", () => {
    expect(checkBill(bill, { today, registryName: "Mwangaza Mission Hospital" }).redFlags)
      .toContain("The bill names Uhai Community Hospital, not Mwangaza Mission Hospital");
    expect(checkBill({ ...bill, facilityName: "UHAI COMMUNITY HOSPITAL, NAIROBI" }, { today, registryName: "Uhai Community Hospital" }).redFlags).toEqual([]);
  });

  it("doesn't check the sum when the bill has no line items", () => {
    expect(checkBill({ ...bill, lineItems: [] }, { today }).redFlags).toEqual([]);
  });
});
