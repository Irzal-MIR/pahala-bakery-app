"use client";

import { useState } from "react";
import { ChefHat, Plus, X, ChevronDown, Clock, Bean } from "lucide-react";
import { useProduksi, type AlokasiOutlet } from "@/lib/produksi-store";
import { useProduk, groupByCategory } from "@/lib/produk-store";
import { loadOutlets } from "@/lib/outlets";
import { useCurrentUser } from "@/lib/users-store";
import { writeAudit } from "@/lib/audit-log";
import { addKonfirmasiNotif, removeByProdEntry } from "@/lib/notif-store";

// ─── Form state ───────────────────────────────────────────────────────────────
type FormAlokasi = { outletId: string; outletName: string; qty: string };

// "dough" = simpan di Dapur Pusat dalam bentuk adonan, belum disebarkan ke outlet
const DOUGH_ID = "dough";

function buildAlokasiTargets() {
  return [
    ...loadOutlets().filter((o) => o.aktif).map((o) => ({ outletId: o.id, outletName: o.name })),
    { outletId: DOUGH_ID, outletName: "Simpan Dough" },
  ];
}

const emptyForm = () => ({
  productId: "",
  jumlah: "",
  alokasi: buildAlokasiTargets().map((o) => ({ ...o, qty: "" })) as FormAlokasi[],
});

// Format jam WITA
function jamWITA(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Makassar" });
}

// ─── Komponen kartu entri ─────────────────────────────────────────────────────
function EntryCard({ entry, onRemove }: { entry: ReturnType<typeof useProduksi>["today"][number]; onRemove: () => void }) {
  return (
    <div className="card flush overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div>
          <p className="font-bold text-pahala-green-dark">{entry.productName}</p>
          <p className="text-sm text-slate-500">
            Dicatat pukul <span className="font-semibold">{jamWITA(entry.createdAt)}</span> oleh {entry.recordedByName}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold text-pahala-green-dark">{entry.jumlah}<span className="ml-1 text-sm font-semibold text-slate-400">pcs</span></p>
          <button onClick={onRemove} className="mt-0.5 text-xs text-slate-300 hover:text-red-400">hapus</button>
        </div>
      </div>
      {/* Status menggantung — belum dikonfirmasi outlet */}
      <div className="flex items-center gap-2 border-t border-amber-100 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        Menunggu konfirmasi terima dari outlet
      </div>
      <div className="divide-y divide-black/5 border-t border-black/5">
        {entry.alokasi.map((a) => {
          const isDough = a.outletId === "dough";
          return (
            <div key={a.outletId} className={`flex items-center justify-between px-4 py-2 text-sm ${isDough ? "bg-amber-50" : ""}`}>
              <span className={isDough ? "flex items-center gap-1.5 font-semibold text-amber-700" : "text-slate-600"}>
                {isDough && <Bean className="h-3.5 w-3.5" />}
                {a.outletName}
              </span>
              <span className={`font-bold ${isDough ? "text-amber-700" : ""}`}>{a.qty} pcs</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Form tambah produksi ─────────────────────────────────────────────────────
function FormProduksi({ onClose, onSave }: { onClose: () => void; onSave: (data: Parameters<ReturnType<typeof useProduksi>["add"]>[0], id: string) => void }) {
  const [form, setForm] = useState(emptyForm);
  const { user } = useCurrentUser();
  const { aktif: PRODUK_LIST } = useProduk();

  const jumlah = Number(form.jumlah) || 0;
  const totalAlokasi = form.alokasi.reduce((s, a) => s + (Number(a.qty) || 0), 0);
  const kurang = jumlah - totalAlokasi; // positif = kurang, negatif = lebih
  const produk = PRODUK_LIST.find((p) => p.id === form.productId);
  // Harus sama persis — tidak boleh ada sisa
  const canSave = !!form.productId && jumlah > 0 && kurang === 0;

  function setAlokasi(outletId: string, qty: string) {
    setForm((f) => ({ ...f, alokasi: f.alokasi.map((a) => a.outletId === outletId ? { ...a, qty } : a) }));
  }

  function handleSave() {
    if (!canSave || !produk) return;
    const entryId = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID() : `pe-${Date.now()}`;
    const alokasi: AlokasiOutlet[] = form.alokasi
      .map((a) => ({ outletId: a.outletId, outletName: a.outletName, qty: Number(a.qty) || 0 }))
      .filter((a) => a.qty > 0);
    onSave({
      productId: produk.id,
      productName: produk.name,
      jumlah,
      alokasi,
      recordedBy: user.id,
      recordedByName: user.name,
    }, entryId);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-end bg-black/50 backdrop-blur-sm md:justify-center">
      <div className="w-full max-w-lg rounded-t-3xl bg-white md:rounded-2xl">
        {/* Handle */}
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/10 md:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
          <div>
            <h2 className="font-extrabold text-pahala-green-dark">Catat Produksi</h2>
            <p className="text-xs text-slate-400">Realisasi hasil produksi hari ini</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5" style={{ maxHeight: "70vh" }}>
          {/* Pilih produk */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">Produk</label>
            <div className="relative">
              <select
                value={form.productId}
                onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 font-semibold text-pahala-green-dark focus:border-pahala-green focus:outline-none"
              >
                <option value="">-- Pilih produk --</option>
                {groupByCategory(PRODUK_LIST).map(({ category, items }) => (
                  <optgroup key={category} label={category}>
                    {items.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {/* Jumlah diproduksi */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">Jumlah diproduksi</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                placeholder="0"
                value={form.jumlah}
                onChange={(e) => setForm((f) => ({ ...f, jumlah: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right text-xl font-extrabold text-pahala-green-dark focus:border-pahala-green focus:outline-none"
              />
              <span className="shrink-0 font-bold text-slate-500">pcs</span>
            </div>
          </div>

          {/* Alokasi ke outlet */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-slate-700">Alokasi ke outlet</label>
              {jumlah > 0 && (
                <span className={`text-sm font-bold ${kurang < 0 ? "text-red-500" : kurang === 0 ? "text-pahala-green" : "text-amber-500"}`}>
                  {kurang < 0 ? `Kelebihan ${Math.abs(kurang)} pcs` : kurang === 0 ? "Semua teralokasi ✓" : `Kurang ${kurang} pcs`}
                </span>
              )}
            </div>
            <div className="space-y-2">
              {form.alokasi.map((a) => {
                const isDough = a.outletId === DOUGH_ID;
                return (
                  <div key={a.outletId} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${isDough ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                    {isDough && <Bean className="h-4 w-4 shrink-0 text-amber-500" />}
                    <span className={`flex-1 font-semibold ${isDough ? "text-amber-700" : "text-slate-700"}`}>{a.outletName}</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={a.qty}
                      onChange={(e) => setAlokasi(a.outletId, e.target.value)}
                      className={`w-20 rounded-lg border bg-white px-2 py-1.5 text-right font-bold focus:outline-none ${isDough ? "border-amber-200 text-amber-700 focus:border-amber-400" : "border-slate-200 text-pahala-green-dark focus:border-pahala-green"}`}
                    />
                    <span className="text-sm text-slate-400">pcs</span>
                  </div>
                );
              })}
            </div>
            {jumlah > 0 && kurang !== 0 && (
              <p className="mt-2 text-xs text-red-400 font-semibold">Semua hasil produksi harus teralokasi ke outlet, tidak boleh ada sisa.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-black/5 px-5 py-4">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-500">Batal</button>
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
export default function ProduksiPage() {
  const { today, add, remove } = useProduksi();
  const { user } = useCurrentUser();
  const [formOpen, setFormOpen] = useState(false);
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Makassar" }).format(new Date());

  const totalHariIni = today.reduce((s, e) => s + e.jumlah, 0);

  function handleRemove(entry: typeof today[number]) {
    remove(entry.id);
    removeByProdEntry(entry.id);
    writeAudit({
      userId: user.id, userName: user.name, userRole: user.role,
      action: "hapus_produksi",
      detail: `Hapus catatan produksi: ${entry.productName} ${entry.jumlah} pcs (dicatat pukul ${jamWITA(entry.createdAt)})`,
      entityId: entry.id,
    });
  }

  function handleSave(data: Parameters<typeof add>[0], entryId: string) {
    add(data);
    // Notif ke masing-masing outlet (kecuali dough)
    const now = new Date().toISOString();
    const notifs = data.alokasi
      .filter((a) => a.outletId !== "dough")
      .map((a) => ({
        id: `${entryId}-${a.outletId}`,
        prodEntryId: entryId,
        outletId: a.outletId,
        outletName: a.outletName,
        productName: data.productName,
        qty: a.qty,
        catatOleh: data.recordedByName,
        jamCatat: now,
      }));
    if (notifs.length) addKonfirmasiNotif(notifs);
    writeAudit({
      userId: user.id, userName: user.name, userRole: user.role,
      action: "catat_produksi",
      detail: `Catat produksi: ${data.productName} ${data.jumlah} pcs → ${data.alokasi.map((a) => `${a.outletName} ${a.qty}`).join(", ")}`,
      entityId: entryId,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-400">{tanggal}</p>
          <h1 className="h-title text-2xl md:text-3xl">Produksi</h1>
          {totalHariIni > 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Total hari ini: <span className="font-bold text-pahala-green-dark">{totalHariIni} pcs</span>
            </p>
          )}
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-pahala-green px-4 py-2.5 font-bold text-white shadow-sm"
        >
          <Plus className="h-4 w-4" /> Catat
        </button>
      </div>

      {/* Daftar hari ini */}
      {today.length === 0 ? (
        <div className="card flex flex-col items-center py-14 text-center">
          <span className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-pahala-green/10">
            <ChefHat className="h-7 w-7 text-pahala-green" />
          </span>
          <p className="font-bold text-slate-500">Belum ada catatan produksi hari ini</p>
          <p className="mt-1 text-sm text-slate-400">Tekan tombol Catat untuk memulai</p>
          <button
            onClick={() => setFormOpen(true)}
            className="mt-5 flex items-center gap-2 rounded-xl bg-pahala-green px-5 py-2.5 font-bold text-white"
          >
            <Plus className="h-4 w-4" /> Catat Produksi
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {today.map((e) => (
            <EntryCard key={e.id} entry={e} onRemove={() => handleRemove(e)} />
          ))}
        </div>
      )}

      {formOpen && (
        <FormProduksi
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
