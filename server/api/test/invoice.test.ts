import { describe, expect, it } from "vitest";
import { invoiceHash } from "../src/domain/invoice.js";

// Expected values computed independently with Python:
//   hashlib.sha256(facility_pubkey_bytes + b"UCH-2026-018442").hexdigest()
const SYSTEM = "11111111111111111111111111111111"; // 32 zero bytes
const FACILITY = "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw"; // bytes 1..32

describe("invoiceHash", () => {
  it("is sha256 of the facility's 32 key bytes followed by the invoice number", () => {
    expect(invoiceHash(SYSTEM, "UCH-2026-018442")).toBe("106e75dcc7f6d440a49fabba7f8e05b9757022fcb2d748e152709459975c2a1d");
    expect(invoiceHash(FACILITY, "UCH-2026-018442")).toBe("e2ae35cfd93bfe7f99792549d77d23a0b9d534e0f358bf78d2d8b6d3d94bd74d");
  });

  it("treats the same invoice typed differently as the same bill", () => {
    const expected = invoiceHash(FACILITY, "UCH-2026-018442");
    expect(invoiceHash(FACILITY, "  uch-2026-018442 ")).toBe(expected);
    expect(invoiceHash(FACILITY, "UCH 2026 018442".replace(/ /g, "-"))).toBe(expected);
  });

  it("gives different bills at different hospitals different hashes", () => {
    expect(invoiceHash(SYSTEM, "UCH-2026-018442")).not.toBe(invoiceHash(FACILITY, "UCH-2026-018442"));
  });

  it("rejects a facility that isn't a 32-byte Solana address, and an empty invoice number", () => {
    expect(() => invoiceHash("not-a-key", "UCH-1")).toThrow(/facility/i);
    expect(() => invoiceHash(FACILITY, "   ")).toThrow(/invoice/i);
  });
});
