"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { load as loadUsers } from "@/lib/users-store-internal";
import { login, checkPin } from "@/lib/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);

  // Kalau sudah login, langsung ke app
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const s = localStorage.getItem("pahala_session_v2");
      if (s) router.replace("/");
    } catch {}
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!username.trim()) { setErr("Masukkan username"); return; }
    if (pin.length !== 6)  { setErr("PIN harus 6 angka"); return; }

    setLoading(true);
    const users = await loadUsers();
    const user  = users.find(
      (u) => u.active && u.username.toLowerCase() === username.trim().toLowerCase()
    );

    if (!user) { setErr("Username tidak ditemukan"); setLoading(false); return; }
    const pinOk = await checkPin(user.id, pin);
    if (!pinOk) { setErr("PIN salah"); setLoading(false); setPin(""); pinRef.current?.focus(); return; }

    login(user.id);
    router.replace("/");
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      {/* Logo + nama */}
      <div className="flex flex-col items-center gap-3">
        <Image src="/logo.png" alt="Pahala Bakery" width={72} height={72} className="object-contain" priority />
        <div className="text-center leading-tight">
          <p className="brand-name text-2xl">Pahala Bakery</p>
          <p className="text-sm font-semibold text-pahala-indigo">Tersaji Demi Keberkahan</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4">
        <h2 className="text-center text-lg font-bold text-slate-700">Masuk ke Aplikasi</h2>

        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">Username</label>
          <input
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setErr(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") pinRef.current?.focus(); }}
            placeholder="cth. irzal"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
            autoFocus
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">PIN (6 angka)</label>
          <input
            ref={pinRef}
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }}
            placeholder="••••••"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-xl tracking-[.5em] focus:border-pahala-green focus:outline-none"
          />
        </div>

        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-sm font-semibold text-red-600">{err}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full disabled:opacity-60"
        >
          {loading ? "Memproses…" : "Masuk"}
        </button>
      </form>

      <p className="text-center text-xs text-slate-400">
        Lupa PIN? Hubungi Owner untuk reset.
      </p>
    </div>
  );
}
