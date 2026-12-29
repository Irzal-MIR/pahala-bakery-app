"use client";

import { useSyncExternalStore } from "react";

export type AuditEntry = {
  id: string;
  timestamp: string; // ISO
  userId: string;
  userName: string;
  userRole: string;
  action:
    | "catat_produksi"
    | "hapus_produksi"
    | "terima_kiriman"
    | "batal_terima"
    | "koreksi_terima"
    | "catat_kirim"
    | "hapus_kirim"
    | "opname_buka"
    | "opname_ganti"
    | "opname_tutup"
    | "catat_tarikan"
    | "hapus_tarikan"
    | "tambah_pengguna"
    | "ubah_pengguna";
  detail: string; // deskripsi singkat yang bisa dibaca manusia
  entityId?: string;
};

const KEY = "pahala_audit_v2";
const EMPTY_AUDIT: AuditEntry[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

let _cache: AuditEntry[] | null = null;

function load(): AuditEntry[] {
  if (_cache) return _cache;
  try { const s = localStorage.getItem(KEY); _cache = s ? JSON.parse(s) : []; }
  catch { _cache = []; }
  return _cache!;
}

function persist(next: AuditEntry[]) {
  _cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `al-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function writeAudit(entry: Omit<AuditEntry, "id" | "timestamp">) {
  persist([{ ...entry, id: newId(), timestamp: new Date().toISOString() }, ...load()]);
}

export function useAuditLog() {
  const all = useSyncExternalStore(subscribe, load, () => EMPTY_AUDIT);
  return { all };
}
