"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

export type Produk = {
  id: string;
  name: string;
  category: string;
  unit: string;
  shelfLifeDays: number;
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

let _cache: Produk[] | null = null;
const _subs = new Set<(data: Produk[]) => void>();

function mapRow(row: Record<string, unknown>): Produk {
  return {
    id:            row.id as string,
    name:          row.name as string,
    category:      (row.category as string) ?? "",
    unit:          (row.unit as string) ?? "pcs",
    shelfLifeDays: (row.shelf_life_days as number) ?? 2,
    aktif:         row.aktif as boolean,
    createdAt:     row.created_at as string,
  };
}

async function fetchAll(): Promise<Produk[]> {
  const { data, error } = await supabase.from("produk").select("*").order("created_at");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: Produk[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-produk")
    .on("postgres_changes", { event: "*", schema: "public", table: "produk" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

export function useProduk() {
  const [data, setData] = useState<Produk[]>(_cache ?? []);

  useEffect(() => {
    _subs.add(setData);
    ensureRealtime();
    fetchAll().then((d) => { setData(d); notifySubs(d); });
    return () => { _subs.delete(setData); };
  }, []);

  return { all: data, aktif: data.filter((p) => p.aktif) };
}

export async function addProduk(name: string, category = "", unit = "pcs", shelfLifeDays = 2): Promise<Produk> {
  const item = {
    id: `p-${Date.now()}`,
    name: name.trim(),
    category: category.trim(),
    unit,
    shelf_life_days: shelfLifeDays,
    aktif: true,
    created_at: new Date().toISOString(),
  };
  const { data: row, error } = await supabase.from("produk").insert(item).select().single();
  if (error) throw error;
  const produk = mapRow(row);
  const updated = [...(_cache ?? []), produk];
  _cache = updated;
  notifySubs(updated);
  return produk;
}

export async function updateProduk(id: string, patch: Partial<Pick<Produk, "name" | "category" | "unit" | "shelfLifeDays">>) {
  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined)          dbPatch.name = patch.name.trim();
  if (patch.category !== undefined)      dbPatch.category = patch.category.trim();
  if (patch.unit !== undefined)          dbPatch.unit = patch.unit;
  if (patch.shelfLifeDays !== undefined) dbPatch.shelf_life_days = patch.shelfLifeDays;
  await supabase.from("produk").update(dbPatch).eq("id", id);
  const data = await fetchAll();
  notifySubs(data);
}

export async function toggleProdukAktif(id: string) {
  const current = (_cache ?? []).find((p) => p.id === id);
  if (!current) return;
  await supabase.from("produk").update({ aktif: !current.aktif }).eq("id", id);
  const data = await fetchAll();
  notifySubs(data);
}
