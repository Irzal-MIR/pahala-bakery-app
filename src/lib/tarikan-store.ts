"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

export type Nasib = "BUANG" | "SEDEKAH" | "LAINNYA";
export const NASIB_OPTIONS: { id: Nasib; label: string; color: string }[] = [
  { id: "BUANG",   label: "Dibuang",        color: "red" },
  { id: "SEDEKAH", label: "Disedekahkan",   color: "green" },
  { id: "LAINNYA", label: "Keperluan Lain", color: "slate" },
];

export type TarikanEntry = {
  id: string;
  tanggal: string;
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

let _cache: TarikanEntry[] | null = null;
const _subs = new Set<(data: TarikanEntry[]) => void>();

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function mapRow(row: Record<string, unknown>): TarikanEntry {
  return {
    id:             row.id as string,
    tanggal:        row.tanggal as string,
    outletId:       row.outlet_id as string,
    outletName:     row.outlet_name as string,
    productId:      row.product_id as string,
    productName:    row.product_name as string,
    qty:            row.qty as number,
    nasib:          row.nasib as Nasib,
    keterangan:     (row.keterangan as string) ?? "",
    recordedBy:     row.recorded_by as string,
    recordedByName: row.recorded_by_name as string,
    createdAt:      row.created_at as string,
  };
}

async function fetchAll(): Promise<TarikanEntry[]> {
  const { data, error } = await supabase.from("tarikan").select("*").order("created_at");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: TarikanEntry[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-tarikan")
    .on("postgres_changes", { event: "*", schema: "public", table: "tarikan" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useTarikan() {
  const [data, setData] = useState<TarikanEntry[]>(_cache ?? []);

  useEffect(() => {
    _subs.add(setData);
    ensureRealtime();
    fetchAll().then((d) => { setData(d); notifySubs(d); });
    return () => { _subs.delete(setData); };
  }, []);

  const today = todayWITA();

  return {
    all: data,
    today: data.filter((e) => e.tanggal === today),
    todayForOutlet: (outletId: string) =>
      data.filter((e) => e.tanggal === today && e.outletId === outletId),
    add: (entry: Omit<TarikanEntry, "id" | "tanggal" | "createdAt">) => {
      const id = newId();
      const tanggal = todayWITA();
      const createdAt = new Date().toISOString();
      supabase.from("tarikan").insert({
        id,
        tanggal,
        outlet_id:        entry.outletId,
        outlet_name:      entry.outletName,
        product_id:       entry.productId,
        product_name:     entry.productName,
        qty:              entry.qty,
        nasib:            entry.nasib,
        keterangan:       entry.keterangan,
        recorded_by:      entry.recordedBy,
        recorded_by_name: entry.recordedByName,
        created_at:       createdAt,
      }).then(async () => {
        const d = await fetchAll();
        notifySubs(d);
      });
    },
    remove: (id: string) => {
      supabase.from("tarikan").delete().eq("id", id).then(async () => {
        const d = await fetchAll();
        notifySubs(d);
      });
    },
  };
}
