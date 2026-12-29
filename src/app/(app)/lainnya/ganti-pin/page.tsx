"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { UserCircle, KeyRound, CheckCircle2, ChevronRight, LogOut } from "lucide-react";
import { useCurrentUser, useUsers } from "@/lib/users-store";
import { checkPin, setPin, logout } from "@/lib/auth-store";
import { roleOf } from "@/lib/roles";
import PageHeader from "@/components/PageHeader";

type View = "menu" | "username" | "pin";

// ── Ganti Username ────────────────────────────────────────────────────────────
function GantiUsername({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { user } = useCurrentUser();
  const { users, update } = useUsers();
  const [nilai, setNilai]   = useState(user.username);
  const [err, setErr]       = useState("");
  const [sukses, setSukses] = useState(false);

  function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const baru = nilai.trim().toLowerCase().replace(/\s+/g, "");
    if (!baru)        { setErr("Username tidak boleh kosong"); return; }
    if (baru === user.username) { setErr("Username sama dengan yang sekarang"); return; }
    if (users.some((u) => u.id !== user.id && u.username === baru)) {
      setErr("Username sudah dipakai orang lain"); return;
    }
    update(user.id, { username: baru });
    setSukses(true);
  }

  if (sukses) return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
        <CheckCircle2 className="h-8 w-8 text-green-500" />
      </div>
      <div>
        <p className="text-xl font-bold text-slate-700">Username berhasil diubah</p>
        <p className="mt-1 text-sm text-slate-500">Gunakan username baru untuk login berikutnya.</p>
      </div>
      <button onClick={onDone} className="btn-primary mt-2">Kembali</button>
    </div>
  );

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <button onClick={onBack} className="text-sm font-semibold text-pahala-green">← Kembali</button>
        <h2 className="text-lg font-bold text-slate-700">Ganti Username</h2>
      </div>
      <form onSubmit={handleSimpan} className="card mx-auto max-w-sm space-y-4">
        <p className="text-sm text-slate-500">Username dipakai untuk login. Pilih yang mudah diingat.</p>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">Username baru</label>
          <input
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            value={nilai}
            onChange={(e) => { setNilai(e.target.value); setErr(""); }}
            placeholder="cth. irzal"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
            autoFocus
          />
          <p className="mt-1 text-xs text-slate-400">Username sekarang: <strong>@{user.username}</strong></p>
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-sm font-semibold text-red-600">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onBack} className="btn-secondary flex-1">Batal</button>
          <button type="submit" className="btn-primary flex-1">Simpan</button>
        </div>
      </form>
    </>
  );
}

// ── Ganti PIN ─────────────────────────────────────────────────────────────────
function GantiPin({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { user } = useCurrentUser();
  const [pinLama, setPinLama]       = useState("");
  const [pinBaru, setPinBaru]       = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [err, setErr]               = useState("");
  const [sukses, setSukses]         = useState(false);
  const baruRef = useRef<HTMLInputElement>(null);
  const konfRef = useRef<HTMLInputElement>(null);

  async function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pinLama.length !== 6) { setErr("PIN lama harus 6 angka"); return; }
    const pinOk = await checkPin(user.id, pinLama);
    if (!pinOk) { setErr("PIN lama salah"); return; }
    if (pinBaru.length !== 6)   { setErr("PIN baru harus 6 angka"); return; }
    if (pinBaru !== konfirmasi) { setErr("Konfirmasi PIN tidak cocok"); return; }
    await setPin(user.id, pinBaru);
    setSukses(true);
  }

  if (sukses) return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
        <CheckCircle2 className="h-8 w-8 text-green-500" />
      </div>
      <div>
        <p className="text-xl font-bold text-slate-700">PIN berhasil diubah</p>
        <p className="mt-1 text-sm text-slate-500">PIN baru aktif mulai login berikutnya.</p>
      </div>
      <button onClick={onDone} className="btn-primary mt-2">Kembali</button>
    </div>
  );

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <button onClick={onBack} className="text-sm font-semibold text-pahala-green">← Kembali</button>
        <h2 className="text-lg font-bold text-slate-700">Ganti PIN</h2>
      </div>
      <form onSubmit={handleSimpan} className="card mx-auto max-w-sm space-y-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">PIN Lama</label>
          <input
            type="password" inputMode="numeric" maxLength={6}
            value={pinLama} onChange={(e) => { setPinLama(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") baruRef.current?.focus(); }}
            placeholder="••••••"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-xl tracking-[.5em] focus:border-pahala-green focus:outline-none"
            autoFocus
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">PIN Baru</label>
          <input
            ref={baruRef} type="password" inputMode="numeric" maxLength={6}
            value={pinBaru} onChange={(e) => { setPinBaru(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") konfRef.current?.focus(); }}
            placeholder="••••••"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-xl tracking-[.5em] focus:border-pahala-green focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">Konfirmasi PIN Baru</label>
          <input
            ref={konfRef} type="password" inputMode="numeric" maxLength={6}
            value={konfirmasi} onChange={(e) => { setKonfirmasi(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }}
            placeholder="••••••"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-xl tracking-[.5em] focus:border-pahala-green focus:outline-none"
          />
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-sm font-semibold text-red-600">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onBack} className="btn-secondary flex-1">Batal</button>
          <button type="submit" className="btn-primary flex-1">Simpan PIN</button>
        </div>
      </form>
      <p className="mt-4 text-center text-xs text-slate-400">PIN default: 123456 — segera ganti setelah pertama login.</p>
    </>
  );
}

// ── Main: Akun Saya ───────────────────────────────────────────────────────────
export default function AkunSayaPage() {
  const { user } = useCurrentUser();
  const router = useRouter();
  const [view, setView] = useState<View>("menu");

  if (view === "username") return <GantiUsername onBack={() => setView("menu")} onDone={() => setView("menu")} />;
  if (view === "pin")      return <GantiPin      onBack={() => setView("menu")} onDone={() => setView("menu")} />;

  return (
    <>
      <PageHeader title="Akun Saya" desc="Kelola username dan PIN login" icon={UserCircle} />

      {/* Info user */}
      <div className="card mb-4 flex items-center gap-4 px-5 py-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-pahala-green text-2xl font-bold text-white">
          {user.name.trim().charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-lg font-bold text-slate-700">{user.name}</p>
          <p className="text-sm text-slate-500">@{user.username}</p>
          <p className="text-xs text-slate-400">{roleOf(user.role).label}</p>
        </div>
      </div>

      {/* Menu */}
      <div className="card flush divide-y divide-black/5">
        <button
          onClick={() => setView("username")}
          className="flex w-full items-center gap-4 px-5 py-4 hover:bg-slate-50 text-left"
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100">
            <UserCircle className="h-5 w-5 text-slate-500" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-slate-700">Ganti Username</p>
            <p className="text-sm text-slate-400">Username sekarang: @{user.username}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
        </button>

        <button
          onClick={() => setView("pin")}
          className="flex w-full items-center gap-4 px-5 py-4 hover:bg-slate-50 text-left"
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100">
            <KeyRound className="h-5 w-5 text-slate-500" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-slate-700">Ganti PIN</p>
            <p className="text-sm text-slate-400">Ubah PIN 6 angka untuk login</p>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
        </button>
      </div>

      {/* Tombol Keluar — terlihat di semua device termasuk HP */}
      <button
        onClick={() => { logout(); router.replace("/login"); }}
        className="mt-4 flex w-full items-center gap-4 rounded-2xl border border-red-100 bg-red-50 px-5 py-4 text-left hover:bg-red-100 active:scale-[.99]"
      >
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-100">
          <LogOut className="h-5 w-5 text-red-500" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-red-600">Keluar</p>
          <p className="text-sm text-red-400">Logout dari akun ini</p>
        </div>
      </button>
    </>
  );
}
