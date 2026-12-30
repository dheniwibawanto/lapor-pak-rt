"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LogIn, X, LogOut, ShieldCheck } from "lucide-react";

interface LoginModalButtonProps {
  userName?: string | null;
  isSuperadmin?: boolean;
  className?: string;
  onSuccess?: () => void;
}

export function LoginModalButton({
  userName,
  isSuperadmin,
  className,
  onSuccess,
}: LoginModalButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Username atau password salah");
      return;
    }
    setOpen(false);
    setEmail("");
    setPassword("");
    onSuccess?.();
    router.refresh();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ||
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-white text-xs font-bold shadow transition-colors"
        }
      >
        <LogIn className="w-3.5 h-3.5" />
        {userName ? userName.split(" ")[0] : "Login"}
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#071e1a] border border-white/20 p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#F01825]" />
                {userName ? "Akun Superadmin" : "Login Superadmin"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-[#9fb7b2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {userName ? (
              <div className="space-y-3">
                <p className="text-sm text-[#d4e6e1]">
                  Anda sedang masuk sebagai <strong>{userName}</strong>.
                </p>
                {isSuperadmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push("/admin");
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-sm font-bold text-white"
                  >
                    Buka Panel Pengurus
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold text-white inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-3">
                {error && (
                  <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-3 py-2 text-xs text-red-200">
                    {error}
                  </div>
                )}
                <div>
                  <label className="text-xs font-semibold text-[#9fb7b2] block mb-1">
                    Username
                  </label>
                  <input
                    required
                    type="text"
                    autoFocus
                    placeholder="Masukkan username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#9fb7b2] block mb-1">
                    Password
                  </label>
                  <input
                    required
                    type="password"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                  />
                </div>
                <button
                  disabled={loading}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-sm font-bold text-white disabled:opacity-60"
                >
                  {loading ? "Memproses..." : "Masuk"}
                </button>
              </form>
            )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
