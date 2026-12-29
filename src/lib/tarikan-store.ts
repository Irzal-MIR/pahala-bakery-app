"use client";

import { useSyncExternalStore } from "react";

export type Nasib = "BUANG" | "SEDEKAH" | "LAINNYA";
export const NASIB_OPTIONS: { id: Nasib; label: string; color: string }[] = [
  { id: "BUANG",   label: "Dibuang",        color: "red" },
  { id: "SEDEKAH", label: "Disedekahkan",   color: "green" },
  { id: "LAINNYA", label: "Keperluan Lain", color: "slate" },
];

export type TarikanEntry = {
  id: string;
  tanggal: string; // YYYY-MM-DD WITA
  outletId: string;
  outletName: string;
  productId: string;
  productName: string;
  qty: number;
  nasib: Nasib;
  keterangan: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
};

const KEY = "pahala_tarikan_v2";
const EMPTY_TARIKAN: TarikanEntry[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
let _cache: TarikanEntry[] | null = null;

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function load(): TarikanEntry[] {
  if (_cache) return _cache;
  try {
    const s = localStorage.getItem(KEY);
    _cache = s ? JSON.parse(s) : [];
  } catch { _cache = []; }
  return _cache!;
}

function persist(next: TarikanEntry[]) {
  _cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useTarikan() {
  const all = useSyncExternalStore(subscribe, load, () => EMPTY_TARIKAN);
  const today = todayWITA();
  return {
    all,
    today: all.filter((e) => e.tanggal === today),
    todayForOutlet: (outletId: string) =>
      all.filter((e) => e.tanggal === today && e.outletId === outletId),
    add: (entry: Omit<TarikanEntry, "id" | "tanggal" | "createdAt">) =>
      persist([
        ...load(),
        { ...entry, id: newId(), tanggal: today, createdAt: new Date().toISOString() },
      ]),
    remove: (id: string) => persist(load().filter((e) => e.id !== id)),
  };
}
