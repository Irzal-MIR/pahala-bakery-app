"use client";

import { useSyncExternalStore } from "react";

export type AlokasiOutlet = {
  outletId: string;
  outletName: string;
  qty: number;
};

export type ProdEntry = {
  id: string;
  tanggal: string; // YYYY-MM-DD WITA
  productId: string;
  productName: string;
  jumlah: number;
  alokasi: AlokasiOutlet[]; // total alokasi selalu = jumlah, tidak ada sisa
  recordedBy: string;
  recordedByName: string;
  createdAt: string; // ISO timestamp
};

// Re-export dari produk-store agar semua form pakai data yang sama
export { useProduk } from "@/lib/produk-store";
export type { Produk as ProdukItem } from "@/lib/produk-store";

// Fallback statis untuk kode lama yang belum pakai useProduk()
export const PRODUK_LIST = [
  { id: "p-01", name: "Roti Sobek Coklat" },
  { id: "p-02", name: "Roti Sobek Keju" },
  { id: "p-03", name: "Donat Gula" },
  { id: "p-04", name: "Donat Coklat" },
  { id: "p-05", name: "Croissant" },
  { id: "p-06", name: "Roti Tawar" },
  { id: "p-07", name: "Bolu Kukus" },
];

const KEY = "pahala_produksi_v2";
const EMPTY_PROD: ProdEntry[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: ProdEntry[] | null = null;

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function load(): ProdEntry[] {
  if (_cache) return _cache;
  try {
    const s = localStorage.getItem(KEY);
    _cache = s ? JSON.parse(s) : [];
  } catch { _cache = []; }
  return _cache!;
}

function persist(next: ProdEntry[]) {
  _cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `pe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useProduksi() {
  const all = useSyncExternalStore(subscribe, load, () => EMPTY_PROD);
  const today = todayWITA();
  return {
    all,
    today: all.filter((e) => e.tanggal === today),
    add: (entry: Omit<ProdEntry, "id" | "tanggal" | "createdAt">) =>
      persist([...load(), { ...entry, id: newId(), tanggal: today, createdAt: new Date().toISOString() }]),
    remove: (id: string) => persist(load().filter((e) => e.id !== id)),
  };
}
