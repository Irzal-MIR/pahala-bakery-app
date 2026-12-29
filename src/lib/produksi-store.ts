"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

export type AlokasiOutlet = {
  outletId: string;
  outletName: string;
  qty: number;
};

export type ProdEntry = {
  id: string;
  tanggal: string;
  productId: string;
  productName: string;
  jumlah: number;
  alokasi: AlokasiOutlet[];
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
};

export { useProduk } from "@/lib/produk-store";
export type { Produk as ProdukItem } from "@/lib/produk-store";

export const PRODUK_LIST = [
  { id: "p-01", name: "Roti Sobek Coklat" },
  { id: "p-02", name: "Roti Sobek Keju" },
  { id: "p-03", name: "Donat Gula" },
  { id: "p-04", name: "Donat Coklat" },
  { id: "p-05", name: "Croissant" },
  { id: "p-06", name: "Roti Tawar" },
  { id: "p-07", name: "Bolu Kukus" },
];

let _cache: ProdEntry[] | null = null;
const _subs = new Set<(data: ProdEntry[]) => void>();

function todayWITA() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function mapRow(row: Record<string, unknown>): ProdEntry {
  return {
    id:             row.id as string,
    tanggal:        row.tanggal as string,
    productId:      row.product_id as string,
    productName:    row.product_name as string,
    jumlah:         row.jumlah as number,
    alokasi:        (row.alokasi as AlokasiOutlet[]) ?? [],
    recordedBy:     row.recorded_by as string,
    recordedByName: row.recorded_by_name as string,
    createdAt:      row.created_at as string,
  };
}

async function fetchAll(): Promise<ProdEntry[]> {
  const { data, error } = await supabase.from("produksi").select("*").order("created_at");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: ProdEntry[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-produksi")
    .on("postgres_changes", { event: "*", schema: "public", table: "produksi" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `pe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useProduksi() {
  const [data, setData] = useState<ProdEntry[]>(_cache ?? []);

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
    add: (entry: Omit<ProdEntry, "id" | "tanggal" | "createdAt">) => {
      const id = newId();
      const tanggal = todayWITA();
      const createdAt = new Date().toISOString();
      supabase.from("produksi").insert({
        id,
        tanggal,
        product_id:       entry.productId,
        product_name:     entry.productName,
        jumlah:           entry.jumlah,
        alokasi:          entry.alokasi,
        recorded_by:      entry.recordedBy,
        recorded_by_name: entry.recordedByName,
        created_at:       createdAt,
      }).then(async () => {
        const d = await fetchAll();
        notifySubs(d);
      });
    },
    remove: (id: string) => {
      supabase.from("produksi").delete().eq("id", id).then(async () => {
        const d = await fetchAll();
        notifySubs(d);
      });
    },
  };
}
