"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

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
  qty: number;
  catatan?: string;
};

export type OpnameItem = {
  productId: string;
  productName: string;
  qtyFisik: number;
  kondisi?: KondisiRusak;
};

export type OpnameEntry = {
  id: string;
  tanggal: string;
  shift: Shift;
  outletId: string;
  outletName: string;
  items: OpnameItem[];
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
};

let _cache: OpnameEntry[] | null = null;
const _subs = new Set<(data: OpnameEntry[]) => void>();

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function mapRow(row: Record<string, unknown>): OpnameEntry {
  return {
    id:             row.id as string,
    tanggal:        row.tanggal as string,
    shift:          row.shift as Shift,
    outletId:       row.outlet_id as string,
    outletName:     row.outlet_name as string,
    items:          (row.items as OpnameItem[]) ?? [],
    recordedBy:     row.recorded_by as string,
    recordedByName: row.recorded_by_name as string,
    createdAt:      row.created_at as string,
  };
}

async function fetchAll(): Promise<OpnameEntry[]> {
  const { data, error } = await supabase.from("opname").select("*").order("created_at");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: OpnameEntry[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-opname")
    .on("postgres_changes", { event: "*", schema: "public", table: "opname" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useOpname() {
  const [data, setData] = useState<OpnameEntry[]>(_cache ?? []);

  useEffect(() => {
    _subs.add(setData);
    ensureRealtime();
    fetchAll().then((d) => { setData(d); notifySubs(d); });
    return () => { _subs.delete(setData); };
  }, []);

  const today = todayWITA();
  const todayAll = data.filter((e) => e.tanggal === today);

  return {
    all: data,
    todayAll,
    todayForOutlet: (outletId: string) =>
      todayAll.filter((e) => e.outletId === outletId),
    getEntry: (outletId: string, shift: Shift): OpnameEntry | undefined =>
      todayAll.find((e) => e.outletId === outletId && e.shift === shift),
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
    add: (entry: Omit<OpnameEntry, "id" | "tanggal" | "createdAt">) => {
      const existing = (_cache ?? []).find(
        (e) => e.tanggal === today && e.outletId === entry.outletId && e.shift === entry.shift
      );
      if (existing) return;
      const id = newId();
      const createdAt = new Date().toISOString();
      supabase.from("opname").insert({
        id,
        tanggal:          today,
        shift:            entry.shift,
        outlet_id:        entry.outletId,
        outlet_name:      entry.outletName,
        items:            entry.items,
        recorded_by:      entry.recordedBy,
        recorded_by_name: entry.recordedByName,
        created_at:       createdAt,
      }).then(async () => {
        const d = await fetchAll();
        notifySubs(d);
      });
    },
  };
}

export function getShiftStatusMap(): Record<string, Set<Shift>> {
  const today = todayWITA();
  const all = _cache ?? [];
  const map: Record<string, Set<Shift>> = {};
  all
    .filter((e) => e.tanggal === today)
    .forEach((e) => {
      if (!map[e.outletId]) map[e.outletId] = new Set();
      map[e.outletId].add(e.shift);
    });
  return map;
}
