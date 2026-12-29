"use client";

import { useAuditLog, type AuditEntry } from "@/lib/audit-log";
import { History } from "lucide-react";
import { ROLES } from "@/lib/roles";

function roleLabelOf(raw: string) {
  return ROLES.find((r) => r.id === raw)?.label ?? raw;
}

const ACTION_LABEL: Record<AuditEntry["action"], string> = {
  catat_produksi:   "Catat Produksi",
  hapus_produksi:   "Hapus Produksi",
  terima_kiriman:   "Terima Kiriman",
  batal_terima:     "Batalkan Terima",
  koreksi_terima:   "Koreksi Terima",
  catat_kirim:      "Catat Kirim",
  hapus_kirim:      "Hapus Kirim",
  opname_buka:      "Opname Buka",
  opname_ganti:     "Opname Ganti",
  opname_tutup:     "Opname Tutup",
  catat_tarikan:    "Catat Tarikan",
  hapus_tarikan:    "Hapus Tarikan",
  tambah_pengguna:  "Tambah Pengguna",
  ubah_pengguna:    "Ubah Pengguna",
};

const ACTION_COLOR: Partial<Record<AuditEntry["action"], string>> = {
  hapus_produksi:  "text-red-500",
  hapus_kirim:     "text-red-500",
  batal_terima:    "text-red-500",
  catat_produksi:  "text-pahala-green",
  terima_kiriman:  "text-pahala-green",
  koreksi_terima:  "text-amber-600",
};

function formatTs(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    timeZone: "Asia/Makassar",
  });
}

export default function RiwayatPage() {
  const { all } = useAuditLog();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-title text-2xl md:text-3xl">Riwayat Aktivitas</h1>
        <p className="mt-1 text-sm text-slate-400">Semua aktivitas tercatat otomatis — siapa, apa, kapan.</p>
      </div>

      {all.length === 0 ? (
        <div className="card flex flex-col items-center py-14 text-center">
          <History className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-bold text-slate-400">Belum ada aktivitas tercatat</p>
        </div>
      ) : (
        <div className="card flush divide-y divide-black/5">
          {all.map((e) => (
            <div key={e.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={`text-sm font-bold ${ACTION_COLOR[e.action] ?? "text-pahala-indigo"}`}>
                      {ACTION_LABEL[e.action]}
                    </span>
                    <span className="text-xs text-slate-400">oleh</span>
                    <span className="text-sm font-semibold text-slate-700">{e.userName}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{roleLabelOf(e.userRole)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{e.detail}</p>
                </div>
                <p className="shrink-0 text-xs text-slate-400">{formatTs(e.timestamp)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
