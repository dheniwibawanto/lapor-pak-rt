"use client";

import { useState } from "react";
import { Building2, FileText, History, Megaphone, MessageSquare, Users, UserCheck } from "lucide-react";

interface AdminTabsProps {
  reportBadge?: number;
  suratBadge?: number;
  wargaBadge?: number;
  canManageAccounts?: boolean;
  laporanSlot: React.ReactNode;
  suratSlot?: React.ReactNode;
  wargaSlot: React.ReactNode;
  pengumumanSlot: React.ReactNode;
  profilSlot: React.ReactNode;
  akunSlot?: React.ReactNode;
  logSlot?: React.ReactNode;
}

const TABS = [
  { id: "laporan", label: "Laporan", icon: MessageSquare },
  { id: "surat", label: "Surat", icon: FileText },
  { id: "warga", label: "Warga", icon: UserCheck },
  { id: "pengumuman", label: "Pengumuman", icon: Megaphone },
  { id: "profil", label: "Profil RT", icon: Building2 },
  { id: "akun", label: "Akun", icon: Users },
  { id: "log", label: "Log", icon: History },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function AdminTabs({
  reportBadge = 0,
  suratBadge = 0,
  wargaBadge = 0,
  canManageAccounts = true,
  laporanSlot,
  suratSlot,
  wargaSlot,
  pengumumanSlot,
  profilSlot,
  akunSlot,
  logSlot,
}: AdminTabsProps) {
  const [active, setActive] = useState<TabId>("laporan");
  const visibleTabs = canManageAccounts
    ? TABS
    : TABS.filter((t) => t.id !== "akun" && t.id !== "log");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          const isActive = active === t.id;
          const badge =
            t.id === "laporan"
              ? reportBadge
              : t.id === "surat"
              ? suratBadge
              : t.id === "warga"
              ? wargaBadge
              : 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActive(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors ${
                isActive
                  ? "bg-[#7f1017] border-[#F01825] text-white"
                  : "bg-[#071e1a] border-white/10 text-[#9fb7b2] hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
              {badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none font-black ${
                    isActive ? "bg-white/20 text-white" : "bg-[#F01825] text-white"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div>
        {active === "laporan" && laporanSlot}
        {active === "surat" && suratSlot}
        {active === "warga" && <div className="space-y-6">{wargaSlot}</div>}
        {active === "pengumuman" && pengumumanSlot}
        {active === "profil" && profilSlot}
        {active === "akun" && canManageAccounts && akunSlot}
        {active === "log" && canManageAccounts && logSlot}
      </div>
    </div>
  );
}
