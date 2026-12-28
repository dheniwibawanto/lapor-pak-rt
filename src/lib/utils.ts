import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTanggalIndonesia(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function maskNik(last4: string | null | undefined): string {
  if (!last4) return "••••••••••••";
  return `••••••••••••${last4}`;
}

export const REPORT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  diajukan: "Diajukan",
  diverifikasi: "Diverifikasi",
  diproses: "Diproses",
  menunggu_konfirmasi: "Menunggu Konfirmasi",
  selesai: "Selesai",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

export const SERVICE_STATUS_LABELS: Record<string, string> = {
  diajukan: "Diajukan",
  diverifikasi: "Diverifikasi",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  selesai: "Selesai",
};
