"use client";

import { useState } from "react";
import { Hourglass, CheckCircle2, AlertTriangle } from "lucide-react";
import { useProduksi } from "@/lib/produksi-store";
import { useProduk } from "@/lib/produk-store";
import { useOutlets } from "@/lib/outlets";
import { useExpDitindak } from "@/lib/exp-store";
import { useCurrentUser } from "@/lib/users-store";
import { useSessionOutlet, } from "@/lib/session-outlet";
import { needsOutletPick } from "@/lib/outlets";

// Hitung tanggal exp (YYYY-MM-DD WITA) dari tanggal produksi + shelfLifeDays
function hitungExp(tanggalProduksi: string, shelfLifeDays: number): string {
  const d = new Date(`${tanggalProduksi}T00:00:00+08:00`);
  d.setDate(d.getDate() + shelfLifeDays);
  return d.toISOString().slice(0, 10);
}

function todayWITA(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
}

function selisihHari(expDate: string): number {
  const today = new Date(`${todayWITA()}T00:00:00+08:00`);
  const exp = new Date(`${expDate}T00:00:00+08:00`);
  return Math.round((exp.getTime() - today.getTime()) / 86400000);
}

function formatTanggal(yyyymmdd: string): string {
  return new Date(`${yyyymmdd}T00:00:00+08:00`).toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
  });
}

type StatusExp = "expired" | "hari_ini" | "besok" | "aman";

function getStatus(sisa: number): StatusExp {
  if (sisa < 0) return "expired";
  if (sisa === 0) return "hari_ini";
  if (sisa === 1) return "besok";
  return "aman";
}

const STATUS_STYLE: Record<StatusExp, { bar: string; badge: string; label: string }> = {
  expired:   { bar: "bg-red-500",    badge: "bg-red-100 text-red-700",    label: "Sudah exp" },
  hari_ini:  { bar: "bg-orange-500", badge: "bg-orange-100 text-orange-700", label: "Exp hari ini" },
  besok:     { bar: "bg-amber-400",  badge: "bg-amber-100 text-amber-700", label: "Exp besok" },
  aman:      { bar: "bg-green-400",  badge: "bg-green-100 text-green-700", label: "Aman" },
};

export default function ExpPage() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);
  const { aktif: outlets } = useOutlets();
  const { all: semua } = useProduksi();
  const { all: produkList } = useProduk();
  const { isDitindak, toggle } = useExpDitindak();

  const [filterOutlet, setFilterOutlet] = useState<string>("ALL");
  const [tampilDitindak, setTampilDitindak] = useState(false);

  // Untuk CREW_OUTLET, paksa filter ke outlet mereka
  const outletFilter = isCrewRole && sessionOutlet ? sessionOutlet.outletId : filterOutlet;

  // Flatten semua entri produksi → per-outlet, hitung exp
  type ItemExp = {
    key: string;
    entryId: string;
    productName: string;
    outletId: string;
    outletName: string;
    qty: number;
    tanggalProduksi: string;
    expDate: string;
    sisaHari: number;
    status: StatusExp;
  };

  const items: ItemExp[] = [];
  for (const entry of semua) {
    const produk = produkList.find((p) => p.id === entry.productId);
    const shelfLife = produk?.shelfLifeDays ?? 2;
    const expDate = hitungExp(entry.tanggal, shelfLife);
    const sisaHari = selisihHari(expDate);

    // Hanya tampilkan yang aman, dekat exp, atau sudah exp (bukan 7+ hari ke depan)
    if (sisaHari > 3) continue;

    for (const alokasi of entry.alokasi) {
      if (alokasi.outletId === "dough") continue;
      if (outletFilter !== "ALL" && alokasi.outletId !== outletFilter) continue;

      items.push({
        key: `${entry.id}::${alokasi.outletId}`,
        entryId: entry.id,
        productName: entry.productName,
        outletId: alokasi.outletId,
        outletName: alokasi.outletName,
        qty: alokasi.qty,
        tanggalProduksi: entry.tanggal,
        expDate,
        sisaHari,
        status: getStatus(sisaHari),
      });
    }
  }

  // Urutkan: expired dulu, lalu terdekat
  items.sort((a, b) => a.sisaHari - b.sisaHari);

  const tampil = tampilDitindak ? items : items.filter((i) => !isDitindak(i.key));
  const jumlahDitindak = items.filter((i) => isDitindak(i.key)).length;
  const jumlahPerlu = items.filter((i) => !isDitindak(i.key) && i.status !== "aman").length;

  return (
    <div className="page-content space-y-5">
      <div>
        <h1 className="h-title text-2xl md:text-3xl flex items-center gap-2">
          <Hourglass className="h-6 w-6 text-amber-500 shrink-0" />
          Cek Exp
        </h1>
        <p className="muted mt-0.5 text-sm font-semibold">
          Produk yang exp dalam 3 hari ke depan atau sudah lewat.
        </p>
      </div>

      {/* Peringatan ringkasan */}
      {jumlahPerlu > 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
          <p className="text-sm font-semibold text-red-700">
            {jumlahPerlu} item perlu ditindak sekarang
          </p>
        </div>
      )}
      {jumlahPerlu === 0 && items.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500" />
          <p className="text-sm font-semibold text-green-700">Semua item sudah ditindak</p>
        </div>
      )}

      {/* Filter outlet — hanya non-crew */}
      {!isCrewRole && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <button
            onClick={() => setFilterOutlet("ALL")}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-bold ${filterOutlet === "ALL" ? "border-pahala-ink bg-pahala-ink text-white" : "border-slate-200 bg-white"}`}
          >
            Semua outlet
          </button>
          {outlets.map((o) => (
            <button
              key={o.id}
              onClick={() => setFilterOutlet(o.id)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-bold ${filterOutlet === o.id ? "border-pahala-indigo bg-pahala-indigo text-white" : "border-slate-200 bg-white"}`}
            >
              {o.name}
            </button>
          ))}
        </div>
      )}

      {/* List item */}
      {tampil.length === 0 && items.length === 0 && (
        <div className="card py-12 text-center">
          <Hourglass className="mx-auto mb-3 h-10 w-10 text-slate-200" />
          <p className="font-semibold text-slate-400">Tidak ada produk mendekati exp</p>
          <p className="mt-1 text-sm text-slate-300">Semua aman dalam 3 hari ke depan.</p>
        </div>
      )}

      {tampil.length === 0 && items.length > 0 && (
        <div className="card py-10 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-300" />
          <p className="font-semibold text-slate-500">Semua item sudah ditandai ditindak</p>
        </div>
      )}

      <div className="space-y-3">
        {tampil.map((item) => {
          const st = STATUS_STYLE[item.status];
          const done = isDitindak(item.key);
          return (
            <div key={item.key} className={`card flush overflow-hidden ${done ? "opacity-50" : ""}`}>
              <div className={`h-1 w-full ${st.bar}`} />
              <div className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-800">{item.productName}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
                      {item.sisaHari < 0 ? `${Math.abs(item.sisaHari)} hari lalu` : st.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{item.outletName}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Diproduksi {formatTanggal(item.tanggalProduksi)} · Exp {formatTanggal(item.expDate)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-extrabold text-slate-700">
                    {item.qty}
                    <span className="ml-1 text-sm font-normal text-slate-400">pcs</span>
                  </p>
                  <button
                    onClick={() => toggle(item.key)}
                    className={`mt-1 rounded-lg px-3 py-1 text-xs font-bold transition ${
                      done
                        ? "bg-slate-100 text-slate-400 hover:bg-slate-200"
                        : "bg-pahala-green text-white hover:bg-pahala-green-dark"
                    }`}
                  >
                    {done ? "Batalkan" : "Tandai ditindak"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toggle tampil yang sudah ditindak */}
      {jumlahDitindak > 0 && (
        <button
          onClick={() => setTampilDitindak((v) => !v)}
          className="w-full text-center text-sm font-semibold text-slate-400 hover:text-slate-600"
        >
          {tampilDitindak ? "Sembunyikan" : `Tampilkan ${jumlahDitindak} item yang sudah ditindak`}
        </button>
      )}
    </div>
  );
}
