"use client";

import { useRef, useState } from "react";
import { Check, Download, Pencil, Plus, RotateCcw, Upload, UserPlus, X, KeyRound } from "lucide-react";
import { NAV } from "@/components/nav";
import { ROLES, roleOf, isOwnerLevel, type RoleId } from "@/lib/roles";
import { ALL_PERMS, DEFAULT_PERMS, PERM_GROUPS, type PermId } from "@/lib/permissions";
import { useUsers, useCurrentUser, type AppUser } from "@/lib/users-store";
import { setPin, DEFAULT_PIN } from "@/lib/auth-store";
import { downloadCSV, parseCSV } from "@/lib/csv-utils";

type Draft = { name: string; username: string; role: RoleId; placement: string; perms: PermId[] };
const EMPTY: Draft = { name: "", username: "", role: "CREW_OUTLET", placement: "", perms: DEFAULT_PERMS.CREW_OUTLET };

export default function PenggunaPage() {
  const nav = NAV.find((n) => n.href === "/pengguna")!;
  const { users, ready, add, update } = useUsers();
  const { user: currentUser } = useCurrentUser();
  const isOwner = isOwnerLevel(currentUser.role);
  const [filter, setFilter] = useState<RoleId | "ALL" | "NONAKTIF">("ALL");
  const [editing, setEditing] = useState<AppUser | "new" | null>(null);
  const [resetTarget, setResetTarget] = useState<AppUser | null>(null);
  const [importMsg, setImportMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileUserRef = useRef<HTMLInputElement>(null);

  function showMsg(type: "ok" | "err", text: string) {
    setImportMsg({ type, text });
    setTimeout(() => setImportMsg(null), 5000);
  }

  const VALID_ROLES = new Set(ROLES.map((r) => r.id));

  function exportUsers() {
    const rows: (string | number)[][] = [["nama", "username", "peran", "penempatan"]];
    users.forEach((u) => rows.push([u.name, u.username, u.role, u.placement]));
    downloadCSV("pahala_pengguna.csv", rows);
  }

  function handleImportUsers(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileUserRef.current) return;
    fileUserRef.current.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      const startIdx = rows[0]?.[0]?.toLowerCase().includes("nama") ? 1 : 0;
      let ok = 0, skip = 0;
      const existingUsernames = new Set(users.map((u) => u.username.toLowerCase()));
      for (let i = startIdx; i < rows.length; i++) {
        const [nama = "", username = "", peran = "", penempatan = ""] = rows[i];
        const uname = username.toLowerCase().replace(/\s+/g, "");
        if (!nama || !uname) { skip++; continue; }
        if (existingUsernames.has(uname)) { skip++; continue; }
        const role = (VALID_ROLES.has(peran as RoleId) ? peran : "CREW_OUTLET") as RoleId;
        add({ name: nama, username: uname, role, placement: penempatan || "-", perms: DEFAULT_PERMS[role] });
        existingUsernames.add(uname);
        ok++;
      }
      showMsg(ok > 0 ? "ok" : "err", ok > 0
        ? `${ok} pengguna berhasil ditambahkan (PIN default: 123456)${skip > 0 ? `, ${skip} dilewati` : ""}.`
        : `Tidak ada pengguna baru. ${skip} baris dilewati (duplikat username atau data kosong).`);
    };
    reader.readAsText(file, "utf-8");
  }

  const aktif = users.filter((u) => u.active);
  const nonaktif = users.filter((u) => !u.active);
  const activeOwnerCount = aktif.filter((u) => isOwnerLevel(u.role)).length;
  const shown = filter === "NONAKTIF"
    ? nonaktif
    : aktif.filter((u) => filter === "ALL" || u.role === filter);
  const count = (r: RoleId) => aktif.filter((u) => u.role === r).length;

  return (
    <>
      <input ref={fileUserRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportUsers} />

      <div className="mb-4">
        <div className="flex items-center gap-3">
          <span className="icon-chip shrink-0" style={{ ["--c" as string]: nav.color }}>
            {nav.icon && <nav.icon className="h-6 w-6" strokeWidth={2.2} />}
          </span>
          <h1 className="h-title text-2xl md:text-3xl flex-1 min-w-0 truncate">Pengguna</h1>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={exportUsers} title="Export CSV" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100">
              <Download className="h-4 w-4" />
            </button>
            <button onClick={() => fileUserRef.current?.click()} title="Import CSV" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
            </button>
            <button className="btn shrink-0" onClick={() => setEditing("new")}><UserPlus className="h-5 w-5" /> <span className="hidden sm:inline">Tambah Pengguna</span></button>
          </div>
        </div>
        <p className="muted mt-1 pl-[60px] text-sm font-semibold">Kelola akun, peran, dan izin</p>
      </div>

      {importMsg && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ${importMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {importMsg.text}
        </div>
      )}

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <button onClick={() => setFilter("ALL")} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-bold ${filter === "ALL" ? "border-pahala-ink bg-pahala-ink text-white" : "border-slate-200 bg-white"}`}>
          Semua <span className="opacity-60">{aktif.length}</span>
        </button>
        {ROLES.map((r) => (
          <button key={r.id} onClick={() => setFilter(r.id)} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-bold ${filter === r.id ? "text-white" : "border-slate-200 bg-white"}`}
            style={filter === r.id ? { background: r.color, borderColor: r.color } : undefined}>
            {r.label} <span className="opacity-60">{count(r.id)}</span>
          </button>
        ))}
        {nonaktif.length > 0 && (
          <button onClick={() => setFilter("NONAKTIF")} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-bold ${filter === "NONAKTIF" ? "border-slate-500 bg-slate-500 text-white" : "border-slate-200 bg-white text-slate-400"}`}>
            Nonaktif <span className="opacity-60">{nonaktif.length}</span>
          </button>
        )}
      </div>

      <div className="card flush divide-y divide-slate-100">
        {!ready && <p className="p-4 text-sm muted">Memuat…</p>}
        {ready && shown.length === 0 && <p className="p-6 text-center text-sm muted">Belum ada pengguna di peran ini.</p>}
        {shown.map((u) => {
          const r = roleOf(u.role);
          const n = isOwnerLevel(u.role) ? ALL_PERMS.length : u.perms.length;
          return (
            <div key={u.id} className={`flex items-center gap-3 p-4 ${u.active ? "" : "opacity-50"}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold text-white" style={{ background: r.color }}>
                {u.name.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-bold">{u.name}{!u.active && <span className="ml-2 text-xs font-semibold text-slate-400">nonaktif</span>}</p>
                  <span className="shrink-0 rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: r.color }}>{r.label}</span>
                </div>
                <p className="truncate text-sm muted">@{u.username}{u.placement ? ` · ${u.placement}` : ""} · {n} dari {ALL_PERMS.length} izin</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isOwner && u.id !== currentUser.id && (
                  <button
                    aria-label={`Reset PIN ${u.name}`}
                    onClick={() => setResetTarget(u)}
                    title="Reset PIN ke 123456"
                    className="grid h-10 w-10 place-items-center rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 active:scale-95"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                )}
                <button aria-label={`Ubah ${u.name}`} onClick={() => setEditing(u)} className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-slate-600 active:scale-95"><Pencil className="h-4 w-4" /></button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs muted">Data pengguna tersimpan di cloud. PIN default user baru: <strong>123456</strong>.</p>

      {/* Modal konfirmasi reset PIN */}
      {resetTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setResetTarget(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 mx-auto">
              <KeyRound className="h-6 w-6 text-amber-600" />
            </div>
            <h3 className="text-center text-lg font-bold text-slate-800">Reset PIN {resetTarget.name}?</h3>
            <p className="mt-2 text-center text-sm text-slate-500">
              PIN akan dikembalikan ke default <strong>123456</strong>. User perlu ganti PIN setelah login berikutnya.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setResetTarget(null)} className="btn-secondary flex-1">Batal</button>
              <button
                onClick={() => { setPin(resetTarget.id, DEFAULT_PIN); setResetTarget(null); }}
                className="flex-1 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white hover:bg-amber-600"
              >
                Ya, Reset PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <UserForm
          initial={editing === "new" ? null : editing}
          existing={users}
          activeOwnerCount={activeOwnerCount}
          onClose={() => setEditing(null)}
          onSave={(d, active) => {
            if (editing === "new") add(d);
            else update(editing.id, { ...d, active });
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function UserForm({ initial, existing, activeOwnerCount, onClose, onSave }: {
  initial: AppUser | null; existing: AppUser[]; activeOwnerCount: number; onClose: () => void; onSave: (d: Draft, active: boolean) => void;
}) {
  const [d, setD] = useState<Draft>(initial
    ? { name: initial.name, username: initial.username, role: initial.role, placement: initial.placement, perms: initial.perms }
    : EMPTY);
  const [active, setActive] = useState(initial?.active ?? true);
  const [err, setErr] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const isOwner = isOwnerLevel(d.role);
  // Proteksi multi-owner: role Owner-level tidak bisa diubah, owner terakhir tidak bisa dinonaktifkan
  const isEditingOwner = isOwnerLevel(initial?.role ?? "CREW_OUTLET");
  const isLastActiveOwner = isEditingOwner && initial?.active && activeOwnerCount <= 1;
  const customized = !isOwner && (d.perms.length !== DEFAULT_PERMS[d.role].length || d.perms.some((p) => !DEFAULT_PERMS[d.role].includes(p)));

  const toggle = (p: PermId) =>
    set("perms", d.perms.includes(p) ? d.perms.filter((x) => x !== p) : [...d.perms, p]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = d.username.trim().toLowerCase().replace(/\s+/g, "");
    if (!d.name.trim()) return setErr("Nama lengkap wajib diisi.");
    if (!username) return setErr("Username wajib diisi.");
    if (existing.some((u) => u.username === username && u.id !== initial?.id)) return setErr("Username sudah dipakai orang lain.");
    onSave({ ...d, name: d.name.trim(), username, placement: d.placement.trim(), perms: isOwner ? ALL_PERMS : d.perms }, active);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 md:items-center" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white px-5 pt-5 md:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold">{initial ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />} {initial ? "Ubah Pengguna" : "Tambah Pengguna"}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-4">
          <label className="field"><span>Nama lengkap</span><input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="Contoh: Siti Aminah" autoFocus /></label>
          <label className="field"><span>Username (untuk login)</span><input className="input" value={d.username} onChange={(e) => set("username", e.target.value)} placeholder="contoh: siti" autoCapitalize="none" autoCorrect="off" /></label>

          <div className="field">
            <span>Peran (jabatan)</span>
            {isEditingOwner && (
              <p className="mb-2 rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-700">
                Peran pemilik tidak bisa diubah. Nonaktifkan akun jika pemilik ini tidak lagi aktif di bisnis.
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ROLES.map((r) => (
                <button type="button" key={r.id}
                  disabled={isEditingOwner}
                  onClick={() => setD((p) => ({ ...p, role: r.id, perms: DEFAULT_PERMS[r.id] }))}
                  className={`flex min-h-[48px] items-center gap-2 rounded-lg border-2 px-3 text-left text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${d.role === r.id ? "text-white" : "border-slate-200 bg-white"}`}
                  style={d.role === r.id ? { background: r.color, borderColor: r.color } : undefined}>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.role === r.id ? "#fff" : r.color }} />
                  <span>{r.label}<span className={`block text-[11px] font-semibold ${d.role === r.id ? "text-white/80" : "text-slate-400"}`}>{r.group}</span></span>
                </button>
              ))}
            </div>
          </div>

          <label className="field"><span>Penempatan</span><input className="input" value={d.placement} onChange={(e) => set("placement", e.target.value)} placeholder="Contoh: Central Kitchen atau Outlet A" /></label>

          {/* Izin tugas */}
          <div className="field">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="!mb-0">Yang boleh dilakukan</span>
              {customized && (
                <button type="button" onClick={() => set("perms", DEFAULT_PERMS[d.role])} className="flex items-center gap-1 text-xs font-bold text-pahala-green-dark">
                  <RotateCcw className="h-3.5 w-3.5" /> Standar {roleOf(d.role).label}
                </button>
              )}
            </div>
            {isOwner && <p className="mb-2 rounded-lg bg-slate-50 p-3 text-xs muted">Pemilik selalu boleh melakukan semuanya.</p>}
            <div className="space-y-3">
              {PERM_GROUPS.map((g) => (
                <div key={g.id} className="overflow-hidden rounded-lg border border-slate-200">
                  <p className="bg-slate-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">{g.label}</p>
                  {g.perms.map((p) => {
                    const on = isOwner || d.perms.includes(p.id);
                    return (
                      <button type="button" key={p.id} disabled={isOwner} onClick={() => toggle(p.id)} className="flex min-h-[48px] w-full items-center gap-3 border-t border-slate-100 px-3 text-left text-sm font-semibold disabled:opacity-60">
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-pahala-green bg-pahala-green text-white" : "border-slate-300"}`}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs muted">Centang otomatis mengikuti peran, tetapi bisa Pak Irzal ubah per orang.</p>
          </div>

          {initial && (
            <div>
              <label className={`flex min-h-[48px] items-center justify-between rounded-lg bg-slate-50 px-3 font-bold ${isLastActiveOwner ? "opacity-50" : ""}`}>
                Akun aktif
                <input type="checkbox" checked={active} disabled={!!isLastActiveOwner} onChange={(e) => setActive(e.target.checked)} className="h-6 w-6 accent-[#00A859]" />
              </label>
              {isLastActiveOwner && (
                <p className="mt-1.5 text-xs font-semibold text-slate-400">Tidak bisa dinonaktifkan — harus ada minimal 1 Owner aktif.</p>
              )}
            </div>
          )}
          {!initial && <p className="rounded-lg bg-slate-50 p-3 text-xs muted">PIN default user baru: <strong>123456</strong>. User bisa ganti PIN sendiri lewat menu Akun Saya setelah login.</p>}
          {err && <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
        </div>

        <div className="sticky bottom-0 -mx-5 mt-5 flex gap-3 border-t border-slate-100 bg-white px-5 pb-5 pt-3">
          <button type="button" className="btn ghost flex-1" onClick={onClose}>Batal</button>
          <button type="submit" className="btn flex-1">Simpan</button>
        </div>
      </form>
    </div>
  );
}
