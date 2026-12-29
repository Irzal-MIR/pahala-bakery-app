"use client";

import { useState } from "react";
import {
  ClipboardList, CheckCircle2, ChevronRight, AlertCircle, X, Package,
  AlertTriangle, ChevronDown, ChevronUp,
} from "lucide-react";
import { useCurrentUser } from "@/lib/users-store";
import { useSessionOutlet } from "@/lib/session-outlet";
import { needsOutletPick, useOutlets, loadOutlets } from "@/lib/outlets";
import { useOpname, SHIFTS, JENIS_KONDISI, type Shift, type KondisiRusak } from "@/lib/opname-store";
import { useProduk, groupByCategory } from "@/lib/produk-store";
import { writeAudit } from "@/lib/audit-log";

type FormQty = Record<string, string>;
type FormKondisi = Record<string, KondisiRusak | null>;

function jamWITA(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar",
  });
}

export default function StokPage() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);

  const { aktif: PRODUK_LIST } = useProduk();
  const { aktif: OUTLETS } = useOutlets();

  const [pickedOutletId, setPickedOutletId] = useState<string>(
    () => loadOutlets().find((o) => o.aktif)?.id ?? ""
  );

  const activeOutletId = isCrewRole ? sessionOutlet?.outletId : pickedOutletId;
  const activeOutletName = isCrewRole
    ? sessionOutlet?.outletName
    : OUTLETS.find((o) => o.id === pickedOutletId)?.name;
  const { todayForOutlet, getEntry, getPrevEntry, add } = useOpname();
  const todayEntries = activeOutletId ? todayForOutlet(activeOutletId) : [];

  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [qty, setQty] = useState<FormQty>({});
  const [kondisi, setKondisi] = useState<FormKondisi>({});
  const [openKondisi, setOpenKondisi] = useState<string | null>(null); // productId yang panel-nya terbuka

  function startForm(shift: Shift) {
    const init: FormQty = {};
    PRODUK_LIST.forEach((p) => { init[p.id] = ""; });
    setQty(init);
    setKondisi({});
    setOpenKondisi(null);
    setActiveShift(shift);
  }

  function setKondisiField(productId: string, patch: Partial<KondisiRusak>) {
    setKondisi((prev) => {
      const existing = prev[productId] ?? { jenis: "BERJAMUR", qty: 1 };
      return { ...prev, [productId]: { ...existing, ...patch } };
    });
  }

  function clearKondisi(productId: string) {
    setKondisi((prev) => { const next = { ...prev }; delete next[productId]; return next; });
    setOpenKondisi(null);
  }

  function handleSave() {
    if (!activeShift || !activeOutletId || !activeOutletName) return;
    const items = PRODUK_LIST.map((p) => ({
      productId: p.id,
      productName: p.name,
      qtyFisik: Number(qty[p.id]) || 0,
      kondisi: kondisi[p.id] ?? undefined,
    }));
    add({
      shift: activeShift,
      outletId: activeOutletId,
      outletName: activeOutletName,
      items,
      recordedBy: user.id,
      recordedByName: user.name,
    });
    const auditAction = activeShift === "BUKA"
      ? "opname_buka"
      : activeShift === "GANTI"
        ? "opname_ganti"
        : "opname_tutup";
    const rusak = items.filter((i) => i.kondisi);
    writeAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: auditAction,
      detail: `Opname shift ${activeShift} di ${activeOutletName}: ${items
        .filter((i) => i.qtyFisik > 0)
        .map((i) => `${i.productName} ${i.qtyFisik} pcs`)
        .join(", ")}${rusak.length > 0 ? ` | Kondisi rusak: ${rusak.map((i) => `${i.productName} ${i.kondisi?.jenis} ${i.kondisi?.qty} pcs`).join(", ")}` : ""}`,
    });
    setActiveShift(null);
  }

  // CREW_OUTLET belum pilih outlet
  if (isCrewRole && !sessionOutlet) {
    return (
      <div className="card flex flex-col items-center py-14 text-center">
        <AlertCircle className="mb-3 h-10 w-10 text-slate-300" />
        <p className="font-bold text-slate-400">Pilih outlet dulu</p>
        <p className="mt-1 text-sm text-slate-400">Tekan tombol outlet di pojok kanan atas.</p>
      </div>
    );
  }

  const doneShifts = new Set(todayEntries.map((e) => e.shift));

  return (
    <div className="space-y-6">
      {/* Kepala */}
      <div>
        <h1 className="h-title text-2xl md:text-3xl">Stok & Opname</h1>
        {isCrewRole && sessionOutlet ? (
          <p className="mt-1 text-sm text-slate-400">
            Outlet: <span className="font-semibold text-pahala-indigo">{sessionOutlet.outletName}</span>
          </p>
        ) : !isCrewRole ? (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-sm text-slate-500">Outlet:</span>
            <select
              value={pickedOutletId}
              onChange={(e) => { setPickedOutletId(e.target.value); setActiveShift(null); }}
              className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-pahala-indigo focus:border-pahala-green focus:outline-none"
            >
              {OUTLETS.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* ── Stok Produk ─────────────────────────────────────────── */}
      <section className="space-y-2">
        <h2 className="sec-title flex items-center gap-2">
          <Package className="h-4 w-4 text-pahala-green" />
          Stok Produk
        </h2>
        {activeOutletId && (() => {
          const latestEntry = [...SHIFTS].reverse()
            .map((s) => getEntry(activeOutletId, s.id))
            .find(Boolean);
          if (!latestEntry) return (
            <div className="card py-6 text-center text-sm text-slate-400">
              Belum ada data — isi Opname Produk terlebih dahulu.
            </div>
          );
          const shiftLabel = SHIFTS.find((s) => s.id === latestEntry.shift)?.label;
          return (
            <>
              <p className="text-xs text-slate-400">
                Dari {shiftLabel} · {jamWITA(latestEntry.createdAt)} · {latestEntry.recordedByName}
              </p>
              <div className="space-y-2">
                {groupByCategory(PRODUK_LIST).map(({ category, items }) => (
                  <div key={category}>
                    <p className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{category}</p>
                    <div className="card flush divide-y divide-black/5">
                      {items.map((p) => {
                        const item = latestEntry.items.find((i) => i.productId === p.id);
                        const qty = item?.qtyFisik ?? 0;
                        return (
                          <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                            <span className="text-sm font-semibold text-slate-700">{p.name}</span>
                            <span className={`text-lg font-extrabold ${qty === 0 ? "text-slate-300" : "text-pahala-green-dark"}`}>
                              {qty}
                              <span className="ml-1 text-sm font-normal text-slate-400">pcs</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </section>

      {/* ── Opname Produk ───────────────────────────────────────── */}
      <section className="space-y-2">
        <h2 className="sec-title flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-pahala-indigo" />
          Opname Produk
        </h2>
        <div className="card flush divide-y divide-black/5">
          {SHIFTS.map((s) => {
            const done = doneShifts.has(s.id);
            const entry = activeOutletId ? getEntry(activeOutletId, s.id) : undefined;
            const isActive = activeShift === s.id;
            return (
              <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`shift ${done ? "on" : ""}`}>{s.label}</span>
                  <span className="text-xs text-slate-400">{s.jam}</span>
                  {s.optional && !done && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                      opsional
                    </span>
                  )}
                  {done && entry && (
                    <span className="text-xs text-slate-400 truncate">
                      · {jamWITA(entry.createdAt)} oleh {entry.recordedByName}
                    </span>
                  )}
                </div>
                {done ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-pahala-green" />
                ) : isActive ? (
                  <button
                    onClick={() => setActiveShift(null)}
                    className="flex items-center gap-1 text-sm font-bold text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" /> Batal
                  </button>
                ) : (
                  <button
                    onClick={() => startForm(s.id)}
                    disabled={!!activeShift}
                    className="flex items-center gap-1 text-sm font-bold text-pahala-green hover:underline disabled:opacity-40"
                  >
                    Isi <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Form opname inline */}
      {activeShift && activeOutletId && (
        <div className="space-y-4">
          {(() => {
            const s = SHIFTS.find((x) => x.id === activeShift);
            return (
              <h2 className="sec-title">
                Hitung fisik — {s?.label}
                <span className="ml-1.5 font-normal text-slate-400">{s?.jam}</span>
                <span className="ml-2 font-normal text-slate-400">· {activeOutletName}</span>
              </h2>
            );
          })()}

          {/* Panduan referensi */}
          {(() => {
            const prev = getPrevEntry(activeOutletId, activeShift);
            return prev ? (
              <p className="text-xs text-slate-400 -mt-2">
                Angka abu-abu = sisa shift {SHIFTS.find(s => s.id === prev.shift)?.label} sebelumnya.
              </p>
            ) : null;
          })()}

          {(() => {
            const prevEntry = getPrevEntry(activeOutletId, activeShift);
            return (
              <div className="space-y-3">
                {groupByCategory(PRODUK_LIST).map(({ category, items }) => (
                  <div key={category}>
                    <p className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{category}</p>
                    <div className="card flush divide-y divide-black/5">
                      {items.map((p) => {
                        const prevItem = prevEntry?.items.find((i) => i.productId === p.id);
                        const hasKondisi = !!kondisi[p.id];
                        const panelOpen = openKondisi === p.id;
                        const k = kondisi[p.id];
                        return (
                          <div key={p.id}>
                  {/* Baris utama qty */}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-700">{p.name}</p>
                      {prevItem !== undefined && (
                        <p className="text-xs text-slate-400">
                          Ref: {prevItem.qtyFisik} pcs
                        </p>
                      )}
                    </div>
                    {/* Tombol flag kondisi */}
                    <button
                      type="button"
                      onClick={() => setOpenKondisi(panelOpen ? null : p.id)}
                      className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                        hasKondisi
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-400 hover:bg-amber-50 hover:text-amber-500"
                      }`}
                      title="Laporkan kondisi rusak"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {hasKondisi ? `${k?.qty} rusak` : ""}
                      {panelOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={qty[p.id] ?? ""}
                      onChange={(e) =>
                        setQty((q) => ({ ...q, [p.id]: e.target.value }))
                      }
                      className="w-20 rounded-xl border border-slate-200 px-2 py-2.5 text-right font-bold text-pahala-green-dark focus:border-pahala-green focus:outline-none focus:ring-2 focus:ring-pahala-green/20"
                    />
                    <span className="w-6 shrink-0 text-sm text-slate-400">pcs</span>
                  </div>
                  {/* Panel kondisi inline */}
                  {panelOpen && (
                    <div className="border-t border-amber-100 bg-amber-50 px-4 py-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-amber-700">Laporkan kondisi rusak</p>
                        {hasKondisi && (
                          <button
                            type="button"
                            onClick={() => clearKondisi(p.id)}
                            className="text-xs text-slate-400 hover:text-red-500"
                          >
                            Hapus laporan
                          </button>
                        )}
                      </div>
                      {/* Pilih jenis */}
                      <div className="flex flex-wrap gap-2">
                        {JENIS_KONDISI.map((j) => (
                          <button
                            key={j.id}
                            type="button"
                            onClick={() => setKondisiField(p.id, { jenis: j.id })}
                            className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                              (k?.jenis ?? "BERJAMUR") === j.id
                                ? "border-amber-500 bg-amber-500 text-white"
                                : "border-amber-200 bg-white text-amber-700"
                            }`}
                          >
                            {j.emoji} {j.label}
                          </button>
                        ))}
                      </div>
                      {/* Jumlah rusak */}
                      <div className="flex items-center gap-3">
                        <label className="text-xs text-slate-500 shrink-0">Jumlah rusak</label>
                        <input
                          type="number"
                          min={1}
                          max={Number(qty[p.id]) || 999}
                          value={k?.qty ?? 1}
                          onChange={(e) => setKondisiField(p.id, { qty: Math.max(1, Number(e.target.value)) })}
                          className="w-20 rounded-lg border border-amber-200 px-2 py-1.5 text-right text-sm font-bold focus:border-amber-400 focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">pcs</span>
                      </div>
                      {/* Catatan opsional */}
                      <input
                        type="text"
                        placeholder="Catatan (opsional)"
                        value={k?.catatan ?? ""}
                        onChange={(e) => setKondisiField(p.id, { catatan: e.target.value })}
                        className="w-full rounded-lg border border-amber-200 px-3 py-1.5 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setOpenKondisi(null)}
                        className="w-full rounded-lg bg-amber-500 py-2 text-sm font-bold text-white"
                      >
                        Simpan laporan kondisi
                      </button>
                    </div>
                  )}
                </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          <button
            onClick={handleSave}
            className="w-full rounded-xl bg-pahala-green py-3 font-bold text-white"
          >
            Simpan {SHIFTS.find((s) => s.id === activeShift)?.label}
          </button>
        </div>
      )}

      {/* Detail opname hari ini */}
      {todayEntries.length > 0 && !activeShift && (
        <section className="space-y-3">
          <h2 className="sec-title">Detail opname hari ini</h2>
          {[...todayEntries]
            .sort((a, b) => SHIFTS.findIndex((s) => s.id === a.shift) - SHIFTS.findIndex((s) => s.id === b.shift))
            .map((entry) => (
              <div key={entry.id} className="card flush overflow-hidden">
                {/* Header kartu */}
                <div className="flex items-center justify-between gap-3 bg-green-50 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-pahala-green" />
                    <span className="font-bold text-pahala-green-dark">
                      {SHIFTS.find((s) => s.id === entry.shift)?.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {jamWITA(entry.createdAt)} · {entry.recordedByName}
                  </span>
                </div>

                {/* Daftar produk */}
                <div className="divide-y divide-black/5">
                  {entry.items
                    .filter((i) => i.qtyFisik > 0 || i.kondisi)
                    .map((item) => (
                      <div key={item.productId} className="px-4 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-slate-700">{item.productName}</span>
                          <span className="font-bold text-slate-700">
                            {item.qtyFisik}{" "}
                            <span className="text-sm font-normal text-slate-400">pcs</span>
                          </span>
                        </div>
                        {item.kondisi && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="text-xs text-amber-700 font-semibold">
                              {JENIS_KONDISI.find((j) => j.id === item.kondisi?.jenis)?.emoji}{" "}
                              {JENIS_KONDISI.find((j) => j.id === item.kondisi?.jenis)?.label}{" "}
                              {item.kondisi.qty} pcs
                              {item.kondisi.catatan ? ` — ${item.kondisi.catatan}` : ""}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  {entry.items.every((i) => i.qtyFisik === 0 && !i.kondisi) && (
                    <p className="px-4 py-2.5 text-sm text-slate-400">
                      Semua produk: 0 pcs
                    </p>
                  )}
                </div>
              </div>
            ))}
        </section>
      )}

      {/* Kosong */}
      {todayEntries.length === 0 && !activeShift && (
        <div className="card flex flex-col items-center py-14 text-center">
          <ClipboardList className="mb-3 h-10 w-10 text-slate-300" />
          <p className="font-bold text-slate-400">Belum ada opname hari ini</p>
          <p className="mt-1 text-sm text-slate-400">
            Tekan <span className="font-bold">Isi</span> di samping nama shift untuk mulai.
          </p>
        </div>
      )}
    </div>
  );
}
