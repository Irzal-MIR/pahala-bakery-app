"use client";

import { useSyncExternalStore } from "react";

export type Shift = "BUKA" | "GANTI" | "TUTUP";
export const SHIFTS: { id: Shift; label: string; jam: string; optional?: boolean }[] = [
  { id: "BUKA",  label: "Opening",  jam: "07.00" },
  { id: "GANTI", label: "Handover", jam: "13.00", optional: true },
  { id: "TUTUP", label: "Closing",  jam: "21.00" },
];
const SHIFT_ORDER: Shift[] = ["BUKA", "GANTI", "TUTUP"];

export type JenisKondisi = "BERJAMUR" | "BASI" | "PENYOK" | "LAINNYA";
export const JENIS_KONDISI: { id: JenisKondisi; label: string; emoji: string }[] = [
  { id: "BERJAMUR", label: "Berjamur",  emoji: "🍄" },
  { id: "BASI",     label: "Basi",      emoji: "🤢" },
  { id: "PENYOK",   label: "Penyok",    emoji: "📦" },
  { id: "LAINNYA",  label: "Lainnya",   emoji: "⚠️" },
];

export type KondisiRusak = {
  jenis: JenisKondisi;
  qty: number;      // berapa pcs yang rusak
  catatan?: string;
};

export type OpnameItem = {
  productId: string;
  productName: string;
  qtyFisik: number;
  kondisi?: KondisiRusak; // diisi kalau ditemukan produk rusak
};

export type OpnameEntry = {
  id: string;
  tanggal: string; // YYYY-MM-DD WITA
  shift: Shift;
  outletId: string;
  outletName: string;
  items: OpnameItem[];
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
};

const KEY = "pahala_opname_v2";
const EMPTY_OPNAME: OpnameEntry[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
let _cache: OpnameEntry[] | null = null;

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function load(): OpnameEntry[] {
  if (_cache) return _cache;
  try {
    const s = localStorage.getItem(KEY);
    _cache = s ? JSON.parse(s) : [];
  } catch { _cache = []; }
  return _cache!;
}

function persist(next: OpnameEntry[]) {
  _cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useOpname() {
  const all = useSyncExternalStore(subscribe, load, () => EMPTY_OPNAME);
  const today = todayWITA();
  const todayAll = all.filter((e) => e.tanggal === today);

  return {
    all,
    todayAll,
    todayForOutlet: (outletId: string) =>
      todayAll.filter((e) => e.outletId === outletId),

    // Opname shift tertentu untuk outlet hari ini
    getEntry: (outletId: string, shift: Shift): OpnameEntry | undefined =>
      todayAll.find((e) => e.outletId === outletId && e.shift === shift),

    // Shift sebelumnya yang paling dekat (hari ini) sebagai referensi angka
    getPrevEntry: (outletId: string, shift: Shift): OpnameEntry | undefined => {
      const idx = SHIFT_ORDER.indexOf(shift);
      for (let i = idx - 1; i >= 0; i--) {
        const e = todayAll.find(
          (e) => e.outletId === outletId && e.shift === SHIFT_ORDER[i]
        );
        if (e) return e;
      }
      return undefined;
    },

    // Tolak jika shift + outlet sudah ada hari ini (mencegah duplikat)
    add: (entry: Omit<OpnameEntry, "id" | "tanggal" | "createdAt">) => {
      const existing = load().find(
        (e) => e.tanggal === today && e.outletId === entry.outletId && e.shift === entry.shift
      );
      if (existing) return;
      persist([
        ...load(),
        { ...entry, id: newId(), tanggal: today, createdAt: new Date().toISOString() },
      ]);
    },
  };
}

// Untuk beranda: status shift semua outlet hari ini
export function getShiftStatusMap(): Record<string, Set<Shift>> {
  const today = todayWITA();
  const all = load();
  const map: Record<string, Set<Shift>> = {};
  all
    .filter((e) => e.tanggal === today)
    .forEach((e) => {
      if (!map[e.outletId]) map[e.outletId] = new Set();
      map[e.outletId].add(e.shift);
    });
  return map;
}
