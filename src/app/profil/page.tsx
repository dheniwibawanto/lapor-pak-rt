"use client";

import { useEffect, useState } from "react";
import { User, ExternalLink, Target, ListChecks } from "lucide-react";
import { AppShell } from "@/components/AppShell";

interface RtProfileData {
  title: string;
  description: string[];
  kasUrl: string;
  visi: string;
  misi: string[];
}

export default function ProfilPage() {
  const [profile, setProfile] = useState<RtProfileData | null>(null);

  useEffect(() => {
    fetch("/api/admin/profile")
      .then((r) => r.json())
      .then((json) => setProfile(json.data))
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="px-4 lg:px-8 pt-6 space-y-5">
        <div className="flex items-center gap-4">
          <img
            src="/images/pak-rt-portrait.jpg"
            alt="Profil"
            className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-[#F01825]"
          />
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <User className="w-5 h-5 text-[#F01825]" />
              {profile?.title ?? "Profil RT 04 RW 10"}
            </h1>
            <p className="text-xs text-[#9fb7b2]">Informasi resmi lingkungan, visi, dan misi</p>
          </div>
        </div>

        {/* Read-only RT Profile Card */}
        {profile ? (
          <section className="rounded-2xl bg-[#071e1a] border border-emerald-500/25 p-5 space-y-4">
            <div className="space-y-2.5 text-sm text-[#d4e6e1] leading-relaxed">
              {profile.description.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            {profile.kasUrl && (
              <a
                href={profile.kasUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800/70 hover:bg-emerald-700 text-xs font-bold text-white border border-emerald-400/30 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Lihat Transparansi Kas RT
              </a>
            )}

            {profile.visi && (
              <div className="pt-3 border-t border-white/10 space-y-1">
                <h2 className="text-xs font-extrabold uppercase text-emerald-300 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Visi RT 4
                </h2>
                <p className="text-sm text-white/95 leading-relaxed">{profile.visi}</p>
              </div>
            )}

            {profile.misi.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <h2 className="text-xs font-extrabold uppercase text-amber-300 flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5" />
                  Misi RT 4
                </h2>
                <ul className="space-y-1 text-sm text-[#d4e6e1]">
                  {profile.misi.map((m, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-[#F01825] font-bold">{idx + 1}.</span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ) : (
          <div className="h-48 rounded-2xl bg-white/5 animate-pulse" />
        )}
      </div>
    </AppShell>
  );
}
