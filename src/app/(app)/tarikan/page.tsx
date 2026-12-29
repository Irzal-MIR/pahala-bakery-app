"use client";

import { useState } from "react";
import { RotateCcw, Plus, X, ChevronDown, Trash2, Leaf } from "lucide-react";
import { useTarikan, NASIB_OPTIONS, type Nasib, type TarikanEntry } from "@/lib/tarikan-store";
import { useProduk } from "@/lib/produk-store";
import { useOutlets, loadOutlets } from "@/lib/outlets";
import { useCurrentUser } from "@/lib/users-store";
import { useSessionOutlet } from "@/lib/session-outlet";
import { needsOutletPick } from "@/lib/outlets";
import { writeAudit } from "@/lib/audit-log";

function jamWITA(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar",
  });
}

function tanggalWITA(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar",
  });
}

// ─── Badge nasib ──────────────────────────────────────────────────────────────
const NASIB_STYLE: Record<Nasib, string> = {
  BUANG:   "bg-red-50 text-red-600 border-red-200",
  SEDEKAH: "bg-green-50 text-green-600 border-green-200",
  LAINNYA: "bg-slate-100 text-slate-500 border-slate-200",
};

function NasibBadge({ nasib }: { nasib: Nasib }) {
  const opt = NASIB_OPTIONS.find((o) => o.id === nasib)!;
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${NASIB_STYLE[nasib]}`}>
      {opt.label}
    </span>
  );
}

// ─── Kartu satu tarikan ───────────────────────────────────────────────────────
function TarikanCard({ entry, onRemove }: { entry: TarikanEntry; onRemove: () => void }) {
  return (
    <div className="card flush overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-bold text-slate-800">{entry.productName}</p>
            <NasibBadge nasib={entry.nasib} />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {entry.outletName} · {jamWITA(entry.createdAt)} oleh {entry.recordedByName}
          </p>
          {entry.keterangan && (
            <p className="mt-1 text-xs italic text-slate-400">"{entry.keterangan}"</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-extrabold text-slate-700">
            {entry.qty}<span className="ml-1 text-sm font-semibold text-slate-400">pcs</span>
          </p>
          <button onClick={onRemove} className="mt-0.5 text-xs text-slate-300 hover:text-red-400">
            hapus
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Form tarikan (bottom sheet) ──────────────────────────────────────────────
type FormState = {
  productId: string;
  qty: string;
  nasib: Nasib | "";
  keterangan: string;
};

function FormTarikan({
  outletId,
  outletName,
  onClose,
  onSave,
}: {
  outletId: string;
  outletName: string;
  onClose: () => void;
  onSave: (data: Omit<TarikanEntry, "id" | "tanggal" | "createdAt">) => void;
}) {
  const { aktif: PRODUK_LIST } = useProduk();
  const [form, setForm] = useState<FormState>({
    productId: "",
    qty: "",
    nasib: "",
    keterangan: "",
  });

  const qty = Number(form.qty) || 0;
  const perluKeterangan = form.nasib === "LAINNYA";
  const canSave =
    !!form.productId &&
    qty > 0 &&
    !!form.nasib &&
    (!perluKeterangan || form.keterangan.trim().length > 0);

  const { user } = useCurrentUser();

  function handleSave() {
    if (!canSave) return;
    const produk = PRODUK_LIST.find((p) => p.id === form.productId)!;
    onSave({
      outletId,
      outletName,
      productId: produk.id,
      productName: produk.name,
      qty,
      nasib: form.nasib as Nasib,
      keterangan: form.keterangan.trim(),
      recordedBy: user.id,
      recordedByName: user.name,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-end bg-black/50 backdrop-blur-sm md:justify-center">
      <div className="w-full max-w-lg rounded-t-3xl bg-white md:rounded-2xl">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/10 md:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
          <div>
            <h2 className="font-extrabold text-slate-800">Catat Tarikan</h2>
            <p className="text-xs text-slate-400">{outletName}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5" style={{ maxHeight: "70vh" }}>
          {/* Produk */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">Produk</label>
            <div className="relative">
              <select
                value={form.productId}
                onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 font-semibold text-slate-700 focus:border-pahala-green focus:outline-none"
              >
                <option value="">-- Pilih produk --</option>
                {PRODUK_LIST.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {/* Jumlah */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">Jumlah ditarik</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                placeholder="0"
                value={form.qty}
                onChange={(e) => setForm((f) => ({ ...f, qty: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right text-xl font-extrabold text-slate-700 focus:border-pahala-green focus:outline-none"
              />
              <span className="shrink-0 font-bold text-slate-500">pcs</span>
            </div>
          </div>

          {/* Nasib */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">Nasib roti</label>
            <div className="flex gap-2">
              {NASIB_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setForm((f) => ({ ...f, nasib: opt.id, keterangan: opt.id !== "LAINNYA" ? "" : f.keterangan }))}
                  className={`flex-1 rounded-xl border py-2.5 text-sm font-bold transition-colors ${
                    form.nasib === opt.id
                      ? opt.id === "BUANG"
                        ? "border-red-400 bg-red-50 text-red-600"
                        : opt.id === "SEDEKAH"
                          ? "border-green-400 bg-green-50 text-green-600"
                          : "border-slate-400 bg-slate-100 text-slate-600"
                      : "border-slate-200 bg-white text-slate-400"
                  }`}
                >
                  {opt.id === "BUANG" && <Trash2 className="mx-auto mb-1 h-4 w-4" />}
                  {opt.id === "SEDEKAH" && <Leaf className="mx-auto mb-1 h-4 w-4" />}
                  {opt.id === "LAINNYA" && <span className="mx-auto mb-1 block text-base">•••</span>}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Keterangan */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">
              Keterangan
              {perluKeterangan && <span className="ml-1 text-red-500">*wajib</span>}
              {!perluKeterangan && <span className="ml-1 font-normal text-slate-400">(opsional)</span>}
            </label>
            <textarea
              rows={2}
              placeholder={
                form.nasib === "BUANG"
                  ? "Contoh: berjamur, tidak layak konsumsi"
                  : form.nasib === "SEDEKAH"
                    ? "Contoh: diserahkan ke masjid / panti sekitar"
                    : "Jelaskan peruntukan roti ini..."
              }
              value={form.keterangan}
              onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
              className={`w-full resize-none rounded-xl border px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 ${
                perluKeterangan && !form.keterangan.trim()
                  ? "border-red-200 bg-red-50 focus:border-red-400 focus:ring-red-100 placeholder-red-300"
                  : "border-slate-200 bg-slate-50 focus:border-pahala-green focus:ring-pahala-green/20"
              }`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-black/5 px-5 py-4">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-500">
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="flex-1 rounded-xl bg-pahala-green py-3 font-bold text-white disabled:opacity-40"
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Halaman utama ─────────────────────────────────────────────────────────────
export default function TarikanPage() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);

  const { aktif: OUTLETS } = useOutlets();
  const [pickedOutletId, setPickedOutletId] = useState<string>(
    () => loadOutlets().find((o) => o.aktif)?.id ?? ""
  );

  const activeOutletId = isCrewRole ? sessionOutlet?.outletId : pickedOutletId;
  const activeOutletName = isCrewRole
    ? sessionOutlet?.outletName
    : OUTLETS.find((o) => o.id === pickedOutletId)?.name;

  const { today, todayForOutlet, add, remove } = useTarikan();
  const shownEntries = activeOutletId ? todayForOutlet(activeOutletId) : today;

  const [formOpen, setFormOpen] = useState(false);

  const totalHariIni = shownEntries.reduce((s, e) => s + e.qty, 0);

  function handleSave(data: Omit<TarikanEntry, "id" | "tanggal" | "createdAt">) {
    add(data);
    writeAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "catat_tarikan",
      detail: `Tarikan ${data.productName} ${data.qty} pcs dari ${data.outletName} → ${data.nasib}${data.keterangan ? ` (${data.keterangan})` : ""}`,
    });
  }

  function handleRemove(entry: TarikanEntry) {
    remove(entry.id);
    writeAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "hapus_tarikan",
      detail: `Hapus tarikan: ${entry.productName} ${entry.qty} pcs dari ${entry.outletName}`,
      entityId: entry.id,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="h-title text-2xl md:text-3xl">Tarikan</h1>

          {/* Outlet info / picker */}
          {isCrewRole && sessionOutlet ? (
            <p className="mt-1 text-sm text-slate-400">
              Outlet: <span className="font-semibold text-pahala-indigo">{sessionOutlet.outletName}</span>
            </p>
          ) : !isCrewRole ? (
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-sm text-slate-500">Outlet:</span>
              <select
                value={pickedOutletId}
                onChange={(e) => setPickedOutletId(e.target.value)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-sm font-semibold text-pahala-indigo focus:border-pahala-green focus:outline-none"
              >
                {OUTLETS.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
          ) : null}

          {totalHariIni > 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Total hari ini:{" "}
              <span className="font-bold text-slate-700">{totalHariIni} pcs</span>
            </p>
          )}
        </div>

        {activeOutletId && (
          <button
            onClick={() => setFormOpen(true)}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-pahala-green px-4 py-2.5 font-bold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" /> Catat
          </button>
        )}
      </div>

      {/* Daftar tarikan */}
      {shownEntries.length === 0 ? (
        <div className="card flex flex-col items-center py-14 text-center">
          <span className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <RotateCcw className="h-7 w-7 text-slate-400" />
          </span>
          <p className="font-bold text-slate-500">Belum ada tarikan hari ini</p>
          <p className="mt-1 text-sm text-slate-400">
            Roti yang ditarik dari outlet dicatat di sini.
          </p>
          {activeOutletId && (
            <button
              onClick={() => setFormOpen(true)}
              className="mt-5 flex items-center gap-2 rounded-xl bg-pahala-green px-5 py-2.5 font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Catat Tarikan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {shownEntries.map((e) => (
            <TarikanCard key={e.id} entry={e} onRemove={() => handleRemove(e)} />
          ))}
        </div>
      )}

      {formOpen && activeOutletId && activeOutletName && (
        <FormTarikan
          outletId={activeOutletId}
          outletName={activeOutletName}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
