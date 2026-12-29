"use client";

import { useSyncExternalStore } from "react";

// Satu notif per alokasi outlet per entri produksi
export type PendingKonfirmasi = {
  id: string; // `${prodEntryId}-${outletId}`
  prodEntryId: string;
  outletId: string;
  outletName: string;
  productName: string;
  qty: number;
  catatOleh: string;
  jamCatat: string; // ISO timestamp
};

const KEY = "pahala_notif_v2";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: PendingKonfirmasi[] | null = null;

function load(): PendingKonfirmasi[] {
  if (_cache) return _cache;
  try { const s = localStorage.getItem(KEY); _cache = s ? JSON.parse(s) : []; }
  catch { _cache = []; }
  return _cache!;
}

function persist(next: PendingKonfirmasi[]) {
  _cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

// Tambah notif untuk setiap outlet saat produksi dicatat
export function addKonfirmasiNotif(notifs: Omit<PendingKonfirmasi, never>[]) {
  persist([...load(), ...notifs]);
}

// Hapus notif (saat produksi dihapus atau kiriman dikonfirmasi)
export function removeKonfirmasiNotif(ids: string[]) {
  _cache = null;
  persist(load().filter((n) => !ids.includes(n.id)));
}

// Hapus semua notif untuk satu entri produksi
export function removeByProdEntry(prodEntryId: string) {
  _cache = null;
  persist(load().filter((n) => n.prodEntryId !== prodEntryId));
}

const snap = () => load();
const EMPTY_NOTIF: PendingKonfirmasi[] = [];
const serverSnap = () => EMPTY_NOTIF;

export function useKonfirmasiNotif(outletId?: string) {
  const all = useSyncExternalStore(subscribe, snap, serverSnap);
  // Tanpa filter = semua outlet (untuk kepala crew / owner)
  if (!outletId) return all;
  // Dengan filter = hanya outlet ini (untuk crew outlet)
  return all.filter((n) => n.outletId === outletId);
}
