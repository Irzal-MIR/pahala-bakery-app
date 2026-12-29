"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

export type OutletData = {
  id: string;
  name: string;
  aktif: boolean;
  createdAt: string;
};

let _cache: OutletData[] | null = null;
const _subs = new Set<(data: OutletData[]) => void>();

function mapRow(row: Record<string, unknown>): OutletData {
  return {
    id:        row.id as string,
    name:      row.name as string,
    aktif:     row.aktif as boolean,
    createdAt: row.created_at as string,
  };
}

async function fetchAll(): Promise<OutletData[]> {
  const { data, error } = await supabase.from("outlet").select("*").order("created_at");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: OutletData[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-outlet")
    .on("postgres_changes", { event: "*", schema: "public", table: "outlet" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

// Sync accessor — returns current cache (populated after first fetch)
export function loadOutlets(): OutletData[] {
  return _cache ?? [];
}

export function useOutlets() {
  const [data, setData] = useState<OutletData[]>(_cache ?? []);

  useEffect(() => {
    _subs.add(setData);
    ensureRealtime();
    fetchAll().then((d) => { setData(d); notifySubs(d); });
    return () => { _subs.delete(setData); };
  }, []);

  return { all: data, aktif: data.filter((o) => o.aktif) };
}

export async function addOutlet(name: string): Promise<OutletData> {
  const item = {
    id: `outlet-${Date.now()}`,
    name: name.trim(),
    aktif: true,
    created_at: new Date().toISOString(),
  };
  const { data: row, error } = await supabase.from("outlet").insert(item).select().single();
  if (error) throw error;
  const outlet = mapRow(row);
  const updated = [...(_cache ?? []), outlet];
  _cache = updated;
  notifySubs(updated);
  return outlet;
}

export async function updateOutlet(id: string, name: string) {
  await supabase.from("outlet").update({ name: name.trim() }).eq("id", id);
  const data = await fetchAll();
  notifySubs(data);
}

export async function toggleOutletAktif(id: string) {
  const current = (_cache ?? []).find((o) => o.id === id);
  if (!current) return;
  await supabase.from("outlet").update({ aktif: !current.aktif }).eq("id", id);
  const data = await fetchAll();
  notifySubs(data);
}
