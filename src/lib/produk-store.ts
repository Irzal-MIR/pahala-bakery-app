"use client";

import { useSyncExternalStore } from "react";

export type Produk = {
  id: string;
  name: string;
  unit: string;
  shelfLifeDays: number; // berapa hari sejak produksi sebelum exp
  aktif: boolean;
  createdAt: string;
};

const SEED: Produk[] = [
  { id: "p-01", name: "Roti Sobek Coklat", unit: "pcs", shelfLifeDays: 2, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-02", name: "Roti Sobek Keju",   unit: "pcs", shelfLifeDays: 2, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-03", name: "Donat Gula",         unit: "pcs", shelfLifeDays: 2, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-04", name: "Donat Coklat",       unit: "pcs", shelfLifeDays: 2, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-05", name: "Croissant",           unit: "pcs", shelfLifeDays: 1, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-06", name: "Roti Tawar",         unit: "pcs", shelfLifeDays: 3, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "p-07", name: "Bolu Kukus",         unit: "pcs", shelfLifeDays: 2, aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
];

const KEY = "pahala_produk_v1";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: Produk[] | null = null;

function load(): Produk[] {
  if (_cache) return _cache;
  if (typeof window === "undefined") return SEED;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      _cache = JSON.parse(raw) as Produk[];
      return _cache;
    }
  } catch {}
  localStorage.setItem(KEY, JSON.stringify(SEED));
  _cache = [...SEED];
  return _cache;
}

function save(list: Produk[]) {
  _cache = list;
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(list));
  emit();
}

export function useProduk() {
  const all = useSyncExternalStore(subscribe, load, () => SEED);
  const aktif = all.filter((p) => p.aktif);
  return { all, aktif };
}

export function addProduk(name: string, unit = "pcs", shelfLifeDays = 2): Produk {
  const list = load();
  const item: Produk = {
    id: `p-${Date.now()}`,
    name: name.trim(),
    unit,
    shelfLifeDays,
    aktif: true,
    createdAt: new Date().toISOString(),
  };
  save([...list, item]);
  return item;
}

export function updateProduk(id: string, patch: Partial<Pick<Produk, "name" | "unit" | "shelfLifeDays">>) {
  save(load().map((p) => (p.id === id ? { ...p, ...patch } : p)));
}

export function toggleProdukAktif(id: string) {
  save(load().map((p) => (p.id === id ? { ...p, aktif: !p.aktif } : p)));
}
