"use client";

import { useSyncExternalStore } from "react";

export type Produk = {
  id: string;
  name: string;
  category: string; // nama kategori, e.g. "Roti Mucil"
  unit: string;
  shelfLifeDays: number; // berapa hari sejak produksi sebelum exp
  aktif: boolean;
  createdAt: string;
};

export type ProdukGroup = { category: string; items: Produk[] };

export function groupByCategory(list: Produk[]): ProdukGroup[] {
  const map = new Map<string, Produk[]>();
  for (const p of list) {
    const cat = p.category || "Lainnya";
    if (!map.has(cat)) map.set(cat, []);
    map.get(cat)!.push(p);
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
}

const SEED: Produk[] = [];

const KEY = "pahala_produk_v2";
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

export function addProduk(name: string, category = "", unit = "pcs", shelfLifeDays = 2): Produk {
  const list = load();
  const item: Produk = {
    id: `p-${Date.now()}`,
    name: name.trim(),
    category: category.trim(),
    unit,
    shelfLifeDays,
    aktif: true,
    createdAt: new Date().toISOString(),
  };
  save([...list, item]);
  return item;
}

export function updateProduk(id: string, patch: Partial<Pick<Produk, "name" | "category" | "unit" | "shelfLifeDays">>) {
  save(load().map((p) => (p.id === id ? { ...p, ...patch } : p)));
}

export function toggleProdukAktif(id: string) {
  save(load().map((p) => (p.id === id ? { ...p, aktif: !p.aktif } : p)));
}
