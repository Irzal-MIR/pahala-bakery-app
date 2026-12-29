"use client";

import { useState, useEffect } from "react";
import { supabase } from "./supabase";

export type PendingKonfirmasi = {
  id: string;
  prodEntryId: string;
  outletId: string;
  outletName: string;
  productName: string;
  qty: number;
  catatOleh: string;
  jamCatat: string;
};

let _cache: PendingKonfirmasi[] | null = null;
const _subs = new Set<(data: PendingKonfirmasi[]) => void>();

function mapRow(row: Record<string, unknown>): PendingKonfirmasi {
  return {
    id:           row.id as string,
    prodEntryId:  row.prod_entry_id as string,
    outletId:     row.outlet_id as string,
    outletName:   row.outlet_name as string,
    productName:  row.product_name as string,
    qty:          row.qty as number,
    catatOleh:    row.catat_oleh as string,
    jamCatat:     row.jam_catat as string,
  };
}

async function fetchAll(): Promise<PendingKonfirmasi[]> {
  const { data, error } = await supabase.from("konfirmasi_notif").select("*").order("jam_catat");
  if (error || !data) return _cache ?? [];
  _cache = data.map(mapRow);
  return _cache;
}

function notifySubs(data: PendingKonfirmasi[]) { _subs.forEach((f) => f(data)); }

let _rtReady = false;
function ensureRealtime() {
  if (_rtReady || typeof window === "undefined") return;
  _rtReady = true;
  supabase.channel("pahala-notif")
    .on("postgres_changes", { event: "*", schema: "public", table: "konfirmasi_notif" }, async () => {
      const data = await fetchAll();
      notifySubs(data);
    })
    .subscribe();
}

export function useKonfirmasiNotif(filterOutletId?: string) {
  const [data, setData] = useState<PendingKonfirmasi[]>(_cache ?? []);

  useEffect(() => {
    _subs.add(setData);
    ensureRealtime();
    fetchAll().then((d) => { setData(d); notifySubs(d); });
    return () => { _subs.delete(setData); };
  }, []);

  return filterOutletId ? data.filter((n) => n.outletId === filterOutletId) : data;
}

export async function addKonfirmasiNotif(notifs: PendingKonfirmasi[]) {
  if (notifs.length === 0) return;
  const rows = notifs.map((n) => ({
    id:            n.id,
    prod_entry_id: n.prodEntryId,
    outlet_id:     n.outletId,
    outlet_name:   n.outletName,
    product_name:  n.productName,
    qty:           n.qty,
    catat_oleh:    n.catatOleh,
    jam_catat:     n.jamCatat,
  }));
  await supabase.from("konfirmasi_notif").insert(rows);
  const data = await fetchAll();
  notifySubs(data);
}

export async function removeKonfirmasiNotif(ids: string[]) {
  if (ids.length === 0) return;
  await supabase.from("konfirmasi_notif").delete().in("id", ids);
  const data = await fetchAll();
  notifySubs(data);
}

export async function removeByProdEntry(prodEntryId: string) {
  await supabase.from("konfirmasi_notif").delete().eq("prod_entry_id", prodEntryId);
  const data = await fetchAll();
  notifySubs(data);
}
