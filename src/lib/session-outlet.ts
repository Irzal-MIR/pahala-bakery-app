"use client";

import { useSyncExternalStore } from "react";

export type SessionOutletData = {
  userId: string;
  outletId: string;
  outletName: string;
};

const KEY = "pahala_session_outlet_v1";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: SessionOutletData | null | undefined = undefined;

function load(): SessionOutletData | null {
  if (_cache !== undefined) return _cache;
  try {
    const s = localStorage.getItem(KEY);
    if (!s) { _cache = null; return null; }
    _cache = JSON.parse(s) as SessionOutletData;
    return _cache;
  } catch { _cache = null; return null; }
}

// Outlet tersimpan sampai user ganti sendiri atau log out — tidak reset harian.
export function setSessionOutlet(userId: string, outletId: string, outletName: string) {
  _cache = undefined;
  try { localStorage.setItem(KEY, JSON.stringify({ userId, outletId, outletName })); } catch {}
  emit();
}

export function clearSessionOutlet() {
  _cache = undefined;
  try { localStorage.removeItem(KEY); } catch {}
  emit();
}

const snap = () => load();
const serverSnap = () => null;

// Hanya kembalikan outlet jika userId cocok dengan user aktif
export function useSessionOutlet(userId?: string) {
  const data = useSyncExternalStore(subscribe, snap, serverSnap);
  if (!data || !userId || data.userId !== userId) return null;
  return data;
}
