"use client";

import { useSyncExternalStore } from "react";

export type OutletData = {
  id: string;
  name: string;
  aktif: boolean;
  createdAt: string;
};

const SEED: OutletData[] = [
  { id: "outlet-a", name: "Outlet A", aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "outlet-b", name: "Outlet B", aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
  { id: "outlet-c", name: "Outlet C", aktif: true, createdAt: "2024-01-01T00:00:00.000Z" },
];

const KEY = "pahala_outlets_v1";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: OutletData[] | null = null;

export function loadOutlets(): OutletData[] {
  if (_cache) return _cache;
  if (typeof window === "undefined") return SEED;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const stored: OutletData[] = JSON.parse(raw);
      // Merge: seed outlets always present by ID (same as users-store pattern)
      const storedIds = new Set(stored.map((o) => o.id));
      _cache = [...stored, ...SEED.filter((o) => !storedIds.has(o.id))];
      return _cache;
    }
  } catch {}
  localStorage.setItem(KEY, JSON.stringify(SEED));
  _cache = [...SEED];
  return _cache;
}

function save(list: OutletData[]) {
  _cache = list;
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(list));
  emit();
}

export function useOutlets() {
  const all = useSyncExternalStore(subscribe, loadOutlets, () => SEED);
  const aktif = all.filter((o) => o.aktif);
  return { all, aktif };
}

export function addOutlet(name: string): OutletData {
  const list = loadOutlets();
  const item: OutletData = {
    id: `outlet-${Date.now()}`,
    name: name.trim(),
    aktif: true,
    createdAt: new Date().toISOString(),
  };
  save([...list, item]);
  return item;
}

export function updateOutlet(id: string, name: string) {
  save(loadOutlets().map((o) => (o.id === id ? { ...o, name: name.trim() } : o)));
}

export function toggleOutletAktif(id: string) {
  save(loadOutlets().map((o) => (o.id === id ? { ...o, aktif: !o.aktif } : o)));
}
