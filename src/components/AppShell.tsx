"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, LayoutGrid, Plus, Info, User, FileText, Users, ShieldCheck, LogOut, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { LoginModalButton } from "@/components/LoginModalButton";

interface AppShellProps {
  children: React.ReactNode;
  rtLabel?: string;
  isSuperadmin?: boolean;
}

const mobileNav = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/layanan", label: "Layanan", icon: LayoutGrid },
  { href: "/lapor", label: "Buat Laporan", icon: Plus, fab: true },
  { href: "/informasi", label: "Informasi", icon: Info },
  { href: "/profil", label: "Profil", icon: User },
];

const desktopNav = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/warga", label: "Data Warga", icon: Users },
  { href: "/layanan", label: "Surat & Layanan", icon: FileText },
  { href: "/lapor", label: "Buat Laporan", icon: Plus },
  { href: "/informasi", label: "Informasi", icon: Info },
  { href: "/admin", label: "Panel Pengurus", icon: ShieldCheck },
  { href: "/profil", label: "Profil", icon: User },
];

export function AppShell({ children, rtLabel = "RT 4", isSuperadmin: initialSuperadmin }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; email: string; isSuperadmin: boolean } | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        setMe(json.user ?? null);
        setChecked(true);
      })
      .catch(() => setChecked(true));
  }, [pathname]);

  const isSuperadmin = me ? me.isSuperadmin : Boolean(initialSuperadmin);
  const visibleDesktopNav = isSuperadmin
    ? desktopNav
    : desktopNav.filter((item) => item.href !== "/admin");

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMe(null);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#03110F] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#051613] border-r border-white/10 px-4 py-6 z-40">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#F01825] flex items-center justify-center shadow-lg shadow-[#F01825]/25">
            <Home className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-extrabold text-base leading-tight tracking-tight">
              Lapor <span className="text-[#F01825]">Pak RT</span>
            </p>
            <p className="text-xs text-[#9fb7b2]">{rtLabel} · Digital Warga</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1">
          {visibleDesktopNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  active
                    ? "bg-[#7f1017] text-white border border-[#F01825]/40"
                    : "text-[#b7ccc7] hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/10 space-y-2 px-1">
          {me ? (
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/35 p-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-emerald-200 truncate">
                    Login: {me.email}
                  </p>
                  <p className="text-[10px] text-emerald-300/80 uppercase font-bold">
                    {me.isSuperadmin ? "Superadmin Aktif" : "Pengguna"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-[#F01825] text-[11px] font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3 h-3" />
                Keluar
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 space-y-2 text-[11px] text-[#9fb7b2]">
              <div>
                <p className="font-bold text-white/80">
                  {checked ? "Mode Umum" : "Memeriksa..."}
                </p>
                <p className="text-[10px]">Belum login admin</p>
              </div>
              <LoginModalButton
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F01825] hover:bg-[#d1121e] text-white text-xs font-bold shadow transition-colors"
                onSuccess={() => {
                  fetch("/api/auth/me")
                    .then((r) => r.json())
                    .then((json) => setMe(json.user ?? null))
                    .catch(() => {});
                }}
              />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10 w-full">
        <div className="mx-auto max-w-md lg:max-w-4xl">
          {pathname !== "/" && (
            <div className="px-4 lg:px-8 pt-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#d4e6e1] hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Beranda
              </Link>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (matches reference screenshot) */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-[#051412]/95 backdrop-blur border-t border-white/10 px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto max-w-md grid grid-cols-5 items-end h-[72px]">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            if (item.fab) {
              return (
                <div key={item.href} className="flex flex-col items-center justify-end pb-2">
                  <Link
                    href={item.href}
                    aria-label="Buat Laporan"
                    className="-mt-7 w-14 h-14 rounded-full bg-[#F01825] hover:bg-[#d1121e] text-white flex items-center justify-center shadow-[0_6px_24px_rgba(240,24,37,0.45)] ring-4 ring-[#03110F] transition-transform active:scale-95"
                  >
                    <Plus className="w-7 h-7 stroke-[2.5]" />
                  </Link>
                  <span className="text-[11px] font-medium text-white mt-1 leading-none">
                    Buat Laporan
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center h-[60px] my-1.5 mx-1 rounded-xl transition-colors",
                  active
                    ? "bg-[#7f1017] text-white"
                    : "text-[#9fb7b2] hover:text-white"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium mt-1 leading-none">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
