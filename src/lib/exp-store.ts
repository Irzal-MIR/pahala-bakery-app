"use client";

import { useSyncExternalStore } from "react";

// ID = `${prodEntryId}::${outletId}` — entry produksi + outlet yang sudah ditindak
const KEY = "pahala_exp_ditindak_v2";
const EMPTY_SET = new Set<string>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: Set<string> | null = null;

function load(): Set<string> {
  if (_cache) return _cache;
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { _cache = new Set(JSON.parse(raw) as string[]); return _cache; }
  } catch {}
  _cache = new Set();
  return _cache;
}

function save(s: Set<string>) {
  _cache = s;
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(Array.from(s)));
  emit();
}

export function useExpDitindak() {
  const set = useSyncExternalStore(subscribe, load, () => EMPTY_SET);
  return {
    isDitindak: (key: string) => set.has(key),
    toggle: (key: string) => {
      const next = new Set(load());
      if (next.has(key)) { next.delete(key); } else { next.add(key); }
      save(next);
    },
  };
}
