"use client";

import { AlertTriangle, CheckCircle2, Hourglass, ChevronRight, Package, Trash2 } from "lucide-react";
import Link from "next/link";
import { useProduksi } from "@/lib/produksi-store";
import { useTarikan } from "@/lib/tarikan-store";
import { useOpname, SHIFTS, JENIS_KONDISI } from "@/lib/opname-store";
import { useProduk } from "@/lib/produk-store";
import { useOutlets } from "@/lib/outlets";
import { useExpDitindak } from "@/lib/exp-store";

function todayWITA(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}
function hitungExp(tanggal: string, days: number): string {
  const d = new Date(`${tanggal}T00:00:00+08:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function selisihHari(expDate: string): number {
  const today = new Date(`${todayWITA()}T00:00:00+08:00`);
  const exp = new Date(`${expDate}T00:00:00+08:00`);
  return Math.round((exp.getTime() - today.getTime()) / 86400000);
}
function formatTgl(yyyymmdd: string): string {
  return new Date(`${yyyymmdd}T00:00:00+08:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export default function OwnerDashboard() {
  const { all: semProduksi, today: produksiHariIni } = useProduksi();
  const { today: tarikanHariIni } = useTarikan();
  const { all: semOpname } = useOpname();
  const { all: produkList } = useProduk();
  const { aktif: outlets } = useOutlets();
  const { isDitindak } = useExpDitindak();

  const today = todayWITA();
  const opnameToday = semOpname.filter((e) => e.tanggal === today);

  // ── Stat hari ini ──
  const totalProduksi = produksiHariIni.reduce((s, e) => s + e.jumlah, 0);
  const totalBuang    = tarikanHariIni.filter((e) => e.nasib === "BUANG").reduce((s, e) => s + e.qty, 0);
  const totalSedekah  = tarikanHariIni.filter((e) => e.nasib === "SEDEKAH").reduce((s, e) => s + e.qty, 0);
  const totalTarikan  = tarikanHariIni.reduce((s, e) => s + e.qty, 0);

  // ── Alert: Exp items ──
  const expAlerts: { key: string; name: string; outlet: string; sisa: number; expDate: string }[] = [];
  for (const entry of semProduksi) {
    const produk = produkList.find((p) => p.id === entry.productId);
    const shelfLife = produk?.shelfLifeDays ?? 2;
    const expDate = hitungExp(entry.tanggal, shelfLife);
    const sisa = selisihHari(expDate);
    if (sisa > 3) continue;
    for (const alokasi of entry.alokasi) {
      if (alokasi.outletId === "dough") continue;
      const key = `${entry.id}::${alokasi.outletId}`;
      if (!isDitindak(key)) expAlerts.push({ key, name: entry.productName, outlet: alokasi.outletName, sisa, expDate });
    }
  }
  expAlerts.sort((a, b) => a.sisa - b.sisa);

  // ── Alert: Kondisi rusak hari ini ──
  const kondisiAlerts: { outlet: string; product: string; jenis: string; qty: number; catatan?: string }[] = [];
  for (const entry of opnameToday) {
    for (const item of entry.items) {
      if (item.kondisi) {
        kondisiAlerts.push({
          outlet: entry.outletName,
          product: item.productName,
          jenis: JENIS_KONDISI.find((j) => j.id === item.kondisi?.jenis)?.label ?? "",
          qty: item.kondisi.qty,
          catatan: item.kondisi.catatan,
        });
      }
    }
  }

  // ── Alert: Outlet belum opening (kalau sudah lewat jam 08.00) ──
  const jamWITA = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "numeric", hour12: false, timeZone: "Asia/Makassar",
  }).format(new Date()));
  const doneOpening = new Set(opnameToday.filter((e) => e.shift === "BUKA").map((e) => e.outletId));
  const belumOpening = jamWITA >= 8 ? outlets.filter((o) => !doneOpening.has(o.id)) : [];

  // ── Status shift per outlet ──
  const shiftMap: Record<string, Set<string>> = {};
  for (const e of opnameToday) {
    if (!shiftMap[e.outletId]) shiftMap[e.outletId] = new Set();
    shiftMap[e.outletId].add(e.shift);
  }

  const totalAlerts = expAlerts.length + kondisiAlerts.length + belumOpening.length;

  return (
    <div className="space-y-6">
      {/* ── Alert Section ── */}
      {totalAlerts > 0 ? (
        <section className="space-y-2">
          <h2 className="sec-title flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-4 w-4" />
            Perlu tindakan ({totalAlerts})
          </h2>
          {belumOpening.map((o) => (
            <Link key={o.id} href="/stok" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
              <div className="flex-1">
                <p className="font-bold text-red-700">{o.name} belum Opening</p>
                <p className="text-xs text-red-500">Belum ada opname sejak pagi</p>
              </div>
              <ChevronRight className="h-4 w-4 text-red-400" />
            </Link>
          ))}
          {kondisiAlerts.map((a, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div className="flex-1">
                <p className="font-bold text-amber-800">{a.product} — {a.jenis} {a.qty} pcs</p>
                <p className="text-xs text-amber-600">{a.outlet}{a.catatan ? ` · "${a.catatan}"` : ""}</p>
              </div>
            </div>
          ))}
          {expAlerts.slice(0, 3).map((a) => (
            <Link key={a.key} href="/exp" className="flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
              <Hourglass className="h-5 w-5 shrink-0 text-orange-500" />
              <div className="flex-1">
                <p className="font-bold text-orange-800">{a.name}</p>
                <p className="text-xs text-orange-600">
                  {a.outlet} · {a.sisa < 0 ? `Sudah exp ${Math.abs(a.sisa)} hari lalu` : a.sisa === 0 ? "Exp hari ini" : `Exp ${formatTgl(a.expDate)}`}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-orange-400" />
            </Link>
          ))}
          {expAlerts.length > 3 && (
            <Link href="/exp" className="block text-center text-sm font-semibold text-orange-500 py-1">
              +{expAlerts.length - 3} item exp lainnya →
            </Link>
          )}
        </section>
      ) : (
        <div className="flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500" />
          <p className="font-semibold text-green-700">Semua aman — tidak ada yang perlu ditindak</p>
        </div>
      )}

      {/* ── Status shift per outlet ── */}
      <section className="space-y-2">
        <h2 className="sec-title">Status operasional hari ini</h2>
        <div className="card flush divide-y divide-black/5">
          {outlets.map((o) => {
            const done = shiftMap[o.id] ?? new Set();
            return (
              <div key={o.id} className="flex items-center gap-3 px-4 py-3">
                <p className="flex-1 font-semibold text-slate-700">{o.name}</p>
                <div className="flex gap-1.5">
                  {SHIFTS.map((s) => (
                    <span key={s.id} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      done.has(s.id) ? "bg-green-100 text-green-700"
                      : s.optional ? "bg-slate-100 text-slate-300"
                      : "bg-red-50 text-red-400"
                    }`}>
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Stat hari ini ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="sec-title mb-0">Hari ini</h2>
          <Link href="/laporan" className="text-sm font-semibold text-pahala-indigo">
            Lihat laporan →
          </Link>
        </div>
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

        {/* Produksi per produk hari ini */}
        {produksiHariIni.length > 0 && (
          <div className="card flush divide-y divide-black/5">
            {Object.values(
              produksiHariIni.reduce<Record<string, { name: string; total: number }>>((acc, e) => {
                if (!acc[e.productId]) acc[e.productId] = { name: e.productName, total: 0 };
                acc[e.productId].total += e.jumlah;
                return acc;
              }, {})
            ).sort((a, b) => b.total - a.total).map((p) => (
              <div key={p.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-pahala-orange" />
                  <span className="text-sm text-slate-700">{p.name}</span>
                </div>
                <span className="font-bold text-slate-700">{p.total} <span className="text-sm font-normal text-slate-400">pcs</span></span>
              </div>
            ))}
          </div>
        )}

        {/* Tarikan hari ini */}
        {tarikanHariIni.length > 0 && (
          <div className="card flush divide-y divide-black/5">
            {Object.values(
              tarikanHariIni.reduce<Record<string, { name: string; buang: number; sedekah: number; lain: number }>>((acc, e) => {
                if (!acc[e.productId]) acc[e.productId] = { name: e.productName, buang: 0, sedekah: 0, lain: 0 };
                if (e.nasib === "BUANG")   acc[e.productId].buang   += e.qty;
                if (e.nasib === "SEDEKAH") acc[e.productId].sedekah += e.qty;
                if (e.nasib === "LAINNYA") acc[e.productId].lain    += e.qty;
                return acc;
              }, {})
            ).map((p) => (
              <div key={p.name} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Trash2 className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-700">{p.name}</span>
                  </div>
                  <span className="font-bold text-slate-700">{p.buang + p.sedekah + p.lain} <span className="text-sm font-normal text-slate-400">pcs</span></span>
                </div>
                <div className="mt-0.5 flex flex-wrap gap-3 pl-6 text-xs text-slate-400">
                  {p.buang   > 0 && <span className="text-red-500">{p.buang} buang</span>}
                  {p.sedekah > 0 && <span className="text-green-600">{p.sedekah} sedekah</span>}
                  {p.lain    > 0 && <span>{p.lain} lainnya</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
