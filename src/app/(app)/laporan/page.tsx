"use client";

import { useState } from "react";
import { BarChart2, Package, Trash2, Heart, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { isOwnerLevel } from "@/lib/roles";
import { useEffect } from "react";
import { useProduksi } from "@/lib/produksi-store";
import { useTarikan } from "@/lib/tarikan-store";
import { useOutlets } from "@/lib/outlets";
import { useCurrentUser } from "@/lib/users-store";
import { useProduk } from "@/lib/produk-store";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayWITA(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function firstOfMonth(monthsAgo = 0): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo, 1);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(d).slice(0, 8) + "01";
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n + 1);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(d);
}

function daysBetween(from: string, to: string): number {
  return Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1;
}

function labelTanggal(yyyymmdd: string): string {
  const [y, m, d] = yyyymmdd.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function labelBulanYM(ym: string): string {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "numeric" });
}

function dateRange(from: string, to: string): string[] {
  const result: string[] = [];
  const cur = new Date(from);
  const end = new Date(to);
  while (cur <= end) {
    result.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return result;
}

function monthRange(from: string, to: string): string[] {
  const result: string[] = [];
  const [fy, fm] = from.slice(0, 7).split("-").map(Number);
  const [ty, tm] = to.slice(0, 7).split("-").map(Number);
  let y = fy, m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    result.push(`${y}-${String(m).padStart(2, "0")}`);
    m++; if (m > 12) { m = 1; y++; }
  }
  return result;
}

function formatRangeLabel(from: string, to: string): string {
  if (from === to) return labelTanggal(from);
  const days = daysBetween(from, to);
  return `${labelTanggal(from)} – ${labelTanggal(to)} (${days} hari)`;
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function LaporanPage() {
  const { user } = useCurrentUser();
  const router = useRouter();

  const today = todayWITA();

  const [fromDate, setFromDate] = useState(firstOfMonth(0));
  const [toDate,   setToDate]   = useState(today);
  const [filterOutlet, setFilterOutlet] = useState("ALL");
  const [viewMode, setViewMode] = useState<"produk" | "kategori">("kategori");

  const { all: semProduksi } = useProduksi();
  const { all: semTarikan }  = useTarikan();
  const { aktif: outlets }   = useOutlets();
  const { all: allProduk }   = useProduk();

  useEffect(() => {
    if (!isOwnerLevel(user.role)) router.replace("/");
  }, [user.role, router]);

  if (!isOwnerLevel(user.role)) return null;

  // Validasi: from tidak boleh lebih besar dari to
  const fromEff = fromDate <= toDate ? fromDate : toDate;
  const toEff   = fromDate <= toDate ? toDate   : fromDate;

  const totalDays = daysBetween(fromEff, toEff);
  const usePerDay = totalDays <= 35; // ≤35 hari → grafik per hari, lebih → per bulan

  // Filter data
  const produksiFiltered = semProduksi.filter((e) =>
    e.tanggal >= fromEff && e.tanggal <= toEff &&
    (filterOutlet === "ALL" || e.alokasi.some((a) => a.outletId === filterOutlet))
  );
  const tarikanFiltered = semTarikan.filter((e) =>
    e.tanggal >= fromEff && e.tanggal <= toEff &&
    (filterOutlet === "ALL" || e.outletId === filterOutlet)
  );

  // ── Stat ringkasan ──
  const totalProduksi = produksiFiltered.reduce((s, e) => s + e.jumlah, 0);
  const totalBuang    = tarikanFiltered.filter((e) => e.nasib === "BUANG").reduce((s, e) => s + e.qty, 0);
  const totalSedekah  = tarikanFiltered.filter((e) => e.nasib === "SEDEKAH").reduce((s, e) => s + e.qty, 0);
  const totalLainnya  = tarikanFiltered.filter((e) => e.nasib === "LAINNYA").reduce((s, e) => s + e.qty, 0);
  const totalTarikan  = tarikanFiltered.reduce((s, e) => s + e.qty, 0);

  // lookup kategori dari master data
  const kategoriOf = (productId: string): string => {
    return allProduk.find((p) => p.id === productId)?.category || "Lainnya";
  };

  // ── Produksi per produk ──
  const perProduk: Record<string, { name: string; total: number; category: string }> = {};
  for (const e of produksiFiltered) {
    if (!perProduk[e.productId]) perProduk[e.productId] = { name: e.productName, total: 0, category: kategoriOf(e.productId) };
    perProduk[e.productId].total += e.jumlah;
  }
  const produksiList = Object.values(perProduk).sort((a, b) => b.total - a.total);

  // produksi per kategori
  const produksiByKat: Record<string, number> = {};
  for (const p of produksiList) {
    produksiByKat[p.category] = (produksiByKat[p.category] ?? 0) + p.total;
  }
  const produksiKatList = Object.entries(produksiByKat)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  // ── Tarikan per produk ──
  const perTarikan: Record<string, { name: string; buang: number; sedekah: number; lain: number; category: string }> = {};
  for (const e of tarikanFiltered) {
    if (!perTarikan[e.productId]) perTarikan[e.productId] = { name: e.productName, buang: 0, sedekah: 0, lain: 0, category: kategoriOf(e.productId) };
    if (e.nasib === "BUANG")   perTarikan[e.productId].buang   += e.qty;
    if (e.nasib === "SEDEKAH") perTarikan[e.productId].sedekah += e.qty;
    if (e.nasib === "LAINNYA") perTarikan[e.productId].lain    += e.qty;
  }
  const tarikanList = Object.values(perTarikan).sort((a, b) => (b.buang + b.sedekah + b.lain) - (a.buang + a.sedekah + a.lain));

  // tarikan per kategori
  const tarikanByKat: Record<string, { buang: number; sedekah: number; lain: number }> = {};
  for (const p of tarikanList) {
    if (!tarikanByKat[p.category]) tarikanByKat[p.category] = { buang: 0, sedekah: 0, lain: 0 };
    tarikanByKat[p.category].buang   += p.buang;
    tarikanByKat[p.category].sedekah += p.sedekah;
    tarikanByKat[p.category].lain    += p.lain;
  }
  const tarikanKatList = Object.entries(tarikanByKat)
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => (b.buang + b.sedekah + b.lain) - (a.buang + a.sedekah + a.lain));

  // ── Tren (per hari kalau ≤35 hari, per bulan kalau lebih) ──
  const trendProduksi = usePerDay
    ? dateRange(fromEff, toEff).map((d) => ({
        label: labelTanggal(d),
        total: semProduksi.filter((e) => e.tanggal === d &&
          (filterOutlet === "ALL" || e.alokasi.some((a) => a.outletId === filterOutlet))
        ).reduce((s, e) => s + e.jumlah, 0),
      }))
    : monthRange(fromEff, toEff).map((ym) => ({
        label: labelBulanYM(ym),
        total: semProduksi.filter((e) => e.tanggal.slice(0, 7) === ym &&
          (filterOutlet === "ALL" || e.alokasi.some((a) => a.outletId === filterOutlet))
        ).reduce((s, e) => s + e.jumlah, 0),
      }));

  const trendTarikan = usePerDay
    ? dateRange(fromEff, toEff).map((d) => ({
        label: labelTanggal(d),
        total: semTarikan.filter((e) => e.tanggal === d &&
          (filterOutlet === "ALL" || e.outletId === filterOutlet)
        ).reduce((s, e) => s + e.qty, 0),
      }))
    : monthRange(fromEff, toEff).map((ym) => ({
        label: labelBulanYM(ym),
        total: semTarikan.filter((e) => e.tanggal.slice(0, 7) === ym &&
          (filterOutlet === "ALL" || e.outletId === filterOutlet)
        ).reduce((s, e) => s + e.qty, 0),
      }));

  const maxBar = Math.max(...trendProduksi.map((t) => t.total), ...trendTarikan.map((t) => t.total), 1);
  const showTrend = totalDays > 1;

  return (
    <div className="page-content space-y-6">
      {/* Header */}
      <div>
        <h1 className="h-title text-2xl md:text-3xl flex items-center gap-2">
          <BarChart2 className="h-6 w-6 text-pahala-indigo shrink-0" />
          Laporan
        </h1>
        <p className="muted mt-0.5 text-sm font-semibold">Statistik produksi & tarikan per rentang waktu.</p>
      </div>

      {/* ── Filter tanggal ── */}
      <div className="card space-y-4 p-4">
        {/* Shortcut cepat */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: "7 hari",   from: daysAgo(7),        to: today },
            { label: "30 hari",  from: daysAgo(30),       to: today },
            { label: "Bln ini",  from: firstOfMonth(0),   to: today },
            { label: "3 bln",    from: firstOfMonth(2),   to: today },
            { label: "6 bln",    from: firstOfMonth(5),   to: today },
          ].map((s) => {
            const active = fromDate === s.from && toDate === s.to;
            return (
              <button
                key={s.label}
                onClick={() => { setFromDate(s.from); setToDate(s.to); }}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${active ? "border-pahala-indigo bg-pahala-indigo text-white" : "border-slate-200 bg-white text-slate-600 hover:border-pahala-indigo/40"}`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Date picker */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500">Dari tanggal</label>
            <input
              type="date"
              value={fromDate}
              max={today}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 focus:border-pahala-indigo focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500">Sampai tanggal</label>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max={today}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 focus:border-pahala-indigo focus:outline-none"
            />
          </div>
        </div>

        {/* Filter outlet */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500">Outlet</label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterOutlet("ALL")}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${filterOutlet === "ALL" ? "border-pahala-ink bg-pahala-ink text-white" : "border-slate-200 bg-white"}`}
            >
              Semua outlet
            </button>
            {outlets.map((o) => (
              <button
                key={o.id}
                onClick={() => setFilterOutlet(o.id)}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${filterOutlet === o.id ? "border-pahala-indigo bg-pahala-indigo text-white" : "border-slate-200 bg-white"}`}
              >
                {o.name}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Menampilkan: <strong className="text-slate-600">{formatRangeLabel(fromEff, toEff)}</strong>
          {!usePerDay && <span className="ml-1 text-slate-400">· grafik per bulan</span>}
        </p>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card stat" style={{ ["--c" as string]: "#F58634" }}>
          <p className="muted text-sm font-bold">Diproduksi</p>
          <p className="num mt-1">{totalProduksi}<span className="muted ml-1 text-sm font-semibold">pcs</span></p>
        </div>
        <div className="card stat" style={{ ["--c" as string]: "#0c2a21" }}>
          <p className="muted text-sm font-bold">Total tarikan</p>
          <p className="num mt-1">{totalTarikan}<span className="muted ml-1 text-sm font-semibold">pcs</span></p>
        </div>
        <div className="card stat" style={{ ["--c" as string]: "#dc2626" }}>
          <p className="muted text-sm font-bold">Dibuang</p>
          <p className="num mt-1">{totalBuang}<span className="muted ml-1 text-sm font-semibold">pcs</span></p>
        </div>
        <div className="card stat" style={{ ["--c" as string]: "#16a34a" }}>
          <p className="muted text-sm font-bold">Disedekahkan</p>
          <p className="num mt-1">{totalSedekah}<span className="muted ml-1 text-sm font-semibold">pcs</span></p>
        </div>
      </div>
      {totalLainnya > 0 && (
        <p className="-mt-3 text-xs text-slate-400">+ {totalLainnya} pcs keperluan lain</p>
      )}

      {/* ── Tren (hanya kalau lebih dari 1 hari) ── */}
      {showTrend && (
        <section className="space-y-3">
          <h2 className="sec-title">Tren {usePerDay ? "per hari" : "per bulan"}</h2>
          <div className="card p-4 space-y-4">
            {/* Produksi */}
            <div>
              <p className="mb-2 text-xs font-bold text-slate-500 uppercase tracking-wide">Produksi (pcs)</p>
              <div className="space-y-1.5">
                {trendProduksi.map((t) => (
                  <div key={t.label} className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-right text-xs text-slate-400">{t.label}</span>
                    <div className="flex-1 overflow-hidden rounded-full bg-slate-100 h-5">
                      <div
                        className="h-5 rounded-full bg-pahala-orange transition-all"
                        style={{ width: `${(t.total / maxBar) * 100}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-xs font-bold text-slate-600">{t.total}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Tarikan */}
            <div>
              <p className="mb-2 text-xs font-bold text-slate-500 uppercase tracking-wide">Tarikan (pcs)</p>
              <div className="space-y-1.5">
                {trendTarikan.map((t) => (
                  <div key={t.label} className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-right text-xs text-slate-400">{t.label}</span>
                    <div className="flex-1 overflow-hidden rounded-full bg-slate-100 h-5">
                      <div
                        className="h-5 rounded-full bg-red-400 transition-all"
                        style={{ width: `${(t.total / maxBar) * 100}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-xs font-bold text-slate-600">{t.total}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Toggle Per Kategori / Per Produk ── */}
      {(produksiList.length > 0 || tarikanList.length > 0) && (
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start">
          <button
            onClick={() => setViewMode("kategori")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${viewMode === "kategori" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
          >
            Per Kategori
          </button>
          <button
            onClick={() => setViewMode("produk")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${viewMode === "produk" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
          >
            Per Produk
          </button>
        </div>
      )}

      {/* ── Produksi per kategori / produk ── */}
      {produksiList.length > 0 && (
        <section className="space-y-2">
          <h2 className="sec-title">Produksi — {viewMode === "kategori" ? "per kategori" : "per produk"}</h2>
          <div className="card flush divide-y divide-black/5">
            {viewMode === "kategori" ? produksiKatList.map((k) => (
              <div key={k.category} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-pahala-orange" />
                  <span className="text-sm font-semibold text-slate-700">{k.category}</span>
                </div>
                <span className="font-bold text-slate-700">{k.total} <span className="text-sm font-normal text-slate-400">pcs</span></span>
              </div>
            )) : produksiList.map((p) => (
              <div key={p.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Package className="h-4 w-4 text-pahala-orange shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-slate-700 truncate">{p.name}</p>
                    {p.category && <p className="text-xs text-slate-400">{p.category}</p>}
                  </div>
                </div>
                <span className="font-bold text-slate-700 shrink-0">{p.total} <span className="text-sm font-normal text-slate-400">pcs</span></span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Tarikan per kategori / produk ── */}
      {tarikanList.length > 0 && (
        <section className="space-y-2">
          <h2 className="sec-title">Tarikan — {viewMode === "kategori" ? "per kategori" : "per produk"}</h2>
          <div className="card flush divide-y divide-black/5">
            {viewMode === "kategori" ? tarikanKatList.map((k) => {
              const total = k.buang + k.sedekah + k.lain;
              return (
                <div key={k.category} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-700">{k.category}</span>
                    <span className="font-bold text-slate-700">{total} <span className="text-sm font-normal text-slate-400">pcs</span></span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {k.buang > 0 && <span className="flex items-center gap-1 text-xs text-red-600 font-semibold"><Trash2 className="h-3 w-3" />{k.buang} dibuang</span>}
                    {k.sedekah > 0 && <span className="flex items-center gap-1 text-xs text-green-600 font-semibold"><Heart className="h-3 w-3" />{k.sedekah} sedekah</span>}
                    {k.lain > 0 && <span className="flex items-center gap-1 text-xs text-slate-500 font-semibold"><MoreHorizontal className="h-3 w-3" />{k.lain} lainnya</span>}
                  </div>
                </div>
              );
            }) : tarikanList.map((p) => {
              const total = p.buang + p.sedekah + p.lain;
              return (
                <div key={p.name} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-700 truncate">{p.name}</p>
                      {p.category && <p className="text-xs text-slate-400">{p.category}</p>}
                    </div>
                    <span className="font-bold text-slate-700 shrink-0">{total} <span className="text-sm font-normal text-slate-400">pcs</span></span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {p.buang > 0 && <span className="flex items-center gap-1 text-xs text-red-600 font-semibold"><Trash2 className="h-3 w-3" />{p.buang} dibuang</span>}
                    {p.sedekah > 0 && <span className="flex items-center gap-1 text-xs text-green-600 font-semibold"><Heart className="h-3 w-3" />{p.sedekah} sedekah</span>}
                    {p.lain > 0 && <span className="flex items-center gap-1 text-xs text-slate-500 font-semibold"><MoreHorizontal className="h-3 w-3" />{p.lain} lainnya</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {produksiList.length === 0 && tarikanList.length === 0 && (
        <div className="card py-12 text-center">
          <BarChart2 className="mx-auto mb-3 h-10 w-10 text-slate-200" />
          <p className="font-semibold text-slate-400">Belum ada data</p>
          <p className="mt-1 text-sm text-slate-300">Coba pilih rentang bulan yang berbeda.</p>
        </div>
      )}
    </div>
  );
}
