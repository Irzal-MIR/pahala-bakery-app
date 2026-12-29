"use client";

import { useState, useEffect } from "react";
import { PackageCheck, Clock, AlertTriangle, CheckCircle2, Truck, RotateCcw, Timer } from "lucide-react";
import { useKonfirmasiNotif, removeKonfirmasiNotif, addKonfirmasiNotif, type PendingKonfirmasi } from "@/lib/notif-store";
import { writeAudit } from "@/lib/audit-log";
import { useCurrentUser } from "@/lib/users-store";
import { isOwnerLevel } from "@/lib/roles";
import { useSessionOutlet } from "@/lib/session-outlet";
import { needsOutletPick } from "@/lib/outlets";

const CANCEL_WINDOW_MS = 10 * 60 * 1000; // 10 menit

function jamWITA(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Makassar",
  });
}

function tanggalWITA(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar",
  });
}

function formatSisa(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${String(ss).padStart(2, "0")}`;
}

// Hook countdown — update tiap detik sampai 0
function useCountdown(untilMs: number) {
  const [left, setLeft] = useState(() => untilMs - Date.now());
  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => {
      const remaining = untilMs - Date.now();
      setLeft(remaining);
      if (remaining <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [untilMs]);
  return left;
}

// ─── Kartu satu kiriman pending ───────────────────────────────────────────────
function KirimanCard({ item, onKonfirmasi }: {
  item: PendingKonfirmasi;
  onKonfirmasi: (id: string, qtyDiterima: number, keterangan: string) => void;
}) {
  const [qty, setQty] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const qtyNum = Number(qty) || 0;
  const selisih = qtyNum - item.qty;
  const adaSelisih = qtyNum > 0 && selisih !== 0;
  const canConfirm = qtyNum > 0 && (!adaSelisih || keterangan.trim().length > 0);

  return (
    <div className="card flush overflow-hidden">
      {/* Header kiriman */}
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-pahala-green-dark">{item.productName}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            Outlet: <span className="font-semibold text-pahala-indigo">{item.outletName}</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Dicatat {tanggalWITA(item.jamCatat)} · oleh {item.catatOleh}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-extrabold text-pahala-green-dark">
            {item.qty}<span className="ml-1 text-sm font-semibold text-slate-400">pcs</span>
          </p>
          <p className="text-xs text-slate-400">dikirim</p>
        </div>
      </div>

      <div className="border-t border-black/5" />

      {/* Input hitungan terima */}
      <div className="space-y-3 px-4 py-4">
        <p className="text-sm font-bold text-slate-700">
          Hitung dulu — berapa yang kamu terima?
        </p>

        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            placeholder="0"
            value={qty}
            onChange={(e) => { setQty(e.target.value); setKeterangan(""); }}
            className="w-28 rounded-xl border border-slate-200 px-3 py-2.5 text-right text-lg font-bold text-pahala-green-dark focus:border-pahala-green focus:outline-none focus:ring-2 focus:ring-pahala-green/20"
          />
          <span className="text-sm font-semibold text-slate-400">pcs</span>

          {qtyNum > 0 && selisih === 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> Sesuai
            </span>
          )}
          {adaSelisih && (
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${selisih < 0 ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"}`}>
              <AlertTriangle className="h-3.5 w-3.5" />
              {selisih < 0 ? `Kurang ${Math.abs(selisih)}` : `Lebih ${selisih}`} pcs
            </span>
          )}
        </div>

        {/* Keterangan — wajib kalau ada selisih */}
        {adaSelisih && (
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-red-600">
              <AlertTriangle className="h-3.5 w-3.5" />
              Wajib tulis alasan selisih sebelum konfirmasi
            </label>
            <textarea
              rows={2}
              placeholder={selisih < 0 ? "Contoh: 2 roti rusak saat pengiriman" : "Contoh: Dapur kirim lebih dari yang dicatat"}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full resize-none rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-slate-700 placeholder-red-300 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
            />
          </div>
        )}

        <button
          onClick={() => onKonfirmasi(item.id, qtyNum, keterangan)}
          disabled={!canConfirm}
          className="mt-1 w-full rounded-xl bg-pahala-green py-3 font-bold text-white disabled:opacity-40"
        >
          Konfirmasi Terima
        </button>
        {!canConfirm && (
          <p className="text-center text-xs text-slate-400">
            {qtyNum === 0
              ? "Hitung dulu sebelum konfirmasi"
              : "Tulis alasan selisih sebelum konfirmasi"}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Kartu kiriman yang sudah dikonfirmasi ────────────────────────────────────
type KonfirmasiRecord = {
  id: string;
  originalItem: PendingKonfirmasi;
  productName: string;
  outletName: string;
  qtyDikirim: number;
  qtyDiterima: number;
  selisih: number;
  keterangan: string;
  jamTerima: string;
  jamTerimMs: number;
  diterima: string;
};

function SelesaiCard({ rec, onBatal }: {
  rec: KonfirmasiRecord;
  onBatal?: (id: string) => void;
}) {
  const cancelUntil = rec.jamTerimMs + CANCEL_WINDOW_MS;
  const left = useCountdown(cancelUntil);
  const canBatal = left > 0 && !!onBatal;
  const selisihAbs = Math.abs(rec.selisih);

  return (
    <div className="card flush overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-pahala-green" />
            <p className="font-bold text-slate-700">{rec.productName}</p>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {rec.outletName} · diterima pukul <span className="font-semibold">{jamWITA(rec.jamTerima)}</span>
          </p>
          <p className="text-xs text-slate-400">oleh {rec.diterima}</p>
          {rec.keterangan && (
            <p className="mt-1 text-xs italic text-slate-400">&quot;{rec.keterangan}&quot;</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xl font-extrabold text-slate-700">
            {rec.qtyDiterima}<span className="ml-1 text-sm font-semibold text-slate-400">pcs</span>
          </p>
          {rec.selisih !== 0 && (
            <p className={`text-xs font-bold ${rec.selisih < 0 ? "text-red-500" : "text-blue-500"}`}>
              {rec.selisih < 0 ? `− ${selisihAbs}` : `+ ${selisihAbs}`} pcs selisih
            </p>
          )}
        </div>
      </div>

      {/* Tombol batalkan — hanya selama window masih terbuka */}
      {canBatal && (
        <div className="border-t border-black/5 px-4 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Timer className="h-3.5 w-3.5" />
              Bisa dibatalkan: <span className="font-bold text-slate-500">{formatSisa(left)}</span>
            </span>
            <button
              onClick={() => onBatal(rec.id)}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Batalkan
            </button>
          </div>
        </div>
      )}
      {!canBatal && onBatal && (
        <div className="border-t border-black/5 px-4 py-2 text-xs text-slate-400">
          Window pembatalan habis · Hubungi Kepala Crew untuk koreksi
        </div>
      )}
    </div>
  );
}

// ─── Halaman utama ─────────────────────────────────────────────────────────────
export default function KirimPage() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);

  const isKepalaCrewOrOwner = user.role === "KEPALA_CREW" || isOwnerLevel(user.role);
  const filterOutlet = isCrewRole ? sessionOutlet?.outletId : undefined;
  const pending = useKonfirmasiNotif(isKepalaCrewOrOwner ? undefined : filterOutlet);

  const [selesai, setSelesai] = useState<KonfirmasiRecord[]>([]);

  function handleKonfirmasi(notifId: string, qtyDiterima: number, keterangan: string) {
    const item = pending.find((p) => p.id === notifId);
    if (!item) return;

    const now = new Date().toISOString();
    const nowMs = Date.now();
    const selisih = qtyDiterima - item.qty;

    setSelesai((prev) => [
      {
        id: notifId,
        originalItem: item,
        productName: item.productName,
        outletName: item.outletName,
        qtyDikirim: item.qty,
        qtyDiterima,
        selisih,
        keterangan,
        jamTerima: now,
        jamTerimMs: nowMs,
        diterima: user.name,
      },
      ...prev,
    ]);

    removeKonfirmasiNotif([notifId]);

    const selisihNote = selisih === 0
      ? "Sesuai."
      : selisih < 0
        ? `Kurang ${Math.abs(selisih)} pcs. Alasan: "${keterangan}"`
        : `Lebih ${selisih} pcs. Alasan: "${keterangan}"`;

    writeAudit({
      userId: user.id, userName: user.name, userRole: user.role,
      action: "terima_kiriman",
      detail: `Terima kiriman ${item.productName} ${qtyDiterima} pcs di ${item.outletName} (dikirim ${item.qty} pcs). ${selisihNote}`,
      entityId: item.prodEntryId,
    });
  }

  function handleBatal(recordId: string) {
    const rec = selesai.find((r) => r.id === recordId);
    if (!rec) return;

    // Kembalikan ke antrian notif
    addKonfirmasiNotif([rec.originalItem]);
    setSelesai((prev) => prev.filter((r) => r.id !== recordId));

    writeAudit({
      userId: user.id, userName: user.name, userRole: user.role,
      action: "batal_terima",
      detail: `Batalkan konfirmasi terima ${rec.productName} ${rec.qtyDiterima} pcs di ${rec.outletName} (dalam window 10 menit)`,
      entityId: rec.originalItem.prodEntryId,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-title text-2xl md:text-3xl">Kirim & Terima</h1>
        {sessionOutlet && isCrewRole && (
          <p className="mt-1 text-sm text-slate-400">
            Outlet: <span className="font-semibold text-pahala-indigo">{sessionOutlet.outletName}</span>
          </p>
        )}
      </div>

      {/* Antrian */}
      {pending.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-amber-600">
              Menunggu Konfirmasi ({pending.length})
            </h2>
          </div>
          {pending.map((item) => (
            <KirimanCard key={item.id} item={item} onKonfirmasi={handleKonfirmasi} />
          ))}
        </section>
      )}

      {/* Selesai */}
      {selesai.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-pahala-green" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-pahala-green">
              Sudah Dikonfirmasi ({selesai.length})
            </h2>
          </div>
          {selesai.map((rec) => (
            <SelesaiCard key={rec.id} rec={rec} onBatal={handleBatal} />
          ))}
        </section>
      )}

      {/* Kosong */}
      {pending.length === 0 && selesai.length === 0 && (
        <div className="card flex flex-col items-center py-14 text-center">
          <Truck className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-bold text-slate-400">Tidak ada kiriman</p>
          <p className="mt-1 text-sm text-slate-400">Kiriman dari dapur akan muncul di sini.</p>
        </div>
      )}
    </div>
  );
}
