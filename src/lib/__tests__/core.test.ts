import { describe, it, expect } from "vitest";
import { maskNik, formatRupiah } from "../utils";
import { residentSchema, reportSchema } from "../validators";
import { encryptSensitive, decryptSensitive } from "../crypto";

describe("Lapor Pak RT 4 â€” Core helpers", () => {
  it("masks NIK safely keeping only last 4 digits", () => {
    expect(maskNik("1234")).toBe("\u2022".repeat(12) + "1234");
    expect(maskNik(null)).toBe("\u2022".repeat(12));
  });

  it("formats Rupiah in Indonesian locale", () => {
    expect(formatRupiah(249000)).toContain("249.000");
  });

  it("encrypts and decrypts sensitive data with AES-256-GCM", () => {
    const sample = "3174000000001001";
    const enc = encryptSensitive(sample);
    expect(enc).not.toContain(sample);
    expect(decryptSensitive(enc)).toBe(sample);
  });

  it("validates resident schema properly", () => {
    const ok = residentSchema.safeParse({
      fullName: "Budi Santoso",
      nik: "3174000000001001",
      phone: "081312345678",
      address: "Jl. Melati No. 4",
      residentType: "tetap",
    });
    expect(ok.success).toBe(true);

    const bad = residentSchema.safeParse({
      reporterNik: "1234567890123456",
      fullName: "A",
      phone: "123",
      address: "Jl",
      residentType: "tetap",
    });
    expect(bad.success).toBe(false);
  });

  it("validates report schema properly", () => {
    const ok = reportSchema.safeParse({
      type: "keluhan",
      categoryId: "cat-1",
      reporterNik: "1234567890123456",
      title: "Lampu jalan padam",
      description: "Lampu jalan di depan blok A padam sejak semalam.",
      priority: "tinggi",
    });
    expect(ok.success).toBe(true);
  });
});