"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Package, Pencil, Check, X, Eye, EyeOff, MapPin } from "lucide-react";
import { useProduk, addProduk, updateProduk, toggleProdukAktif } from "@/lib/produk-store";
import type { Produk } from "@/lib/produk-store";
import { useOutlets, addOutlet, updateOutlet, toggleOutletAktif } from "@/lib/outlet-store";
import type { OutletData } from "@/lib/outlet-store";
import { useCurrentUser } from "@/lib/users-store";
import { hasAny } from "@/lib/permissions";

function RowProduk({ p, onEdit }: { p: Produk; onEdit: (p: Produk) => void }) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  return (
    <div className={`px-4 py-3 ${!p.aktif ? "opacity-40" : ""}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-700">{p.name}</p>
          <p className="text-xs text-slate-400">{p.unit}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {p.aktif ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">aktif</span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-400">nonaktif</span>
          )}
          <button onClick={() => onEdit(p)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => p.aktif ? setKonfirmasi(true) : toggleProdukAktif(p.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            {p.aktif ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {konfirmasi && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2">
          <p className="text-xs font-semibold text-amber-700">Nonaktifkan produk ini?</p>
          <div className="flex gap-2">
            <button onClick={() => setKonfirmasi(false)} className="text-xs font-bold text-slate-500 hover:underline">Batal</button>
            <button onClick={() => { toggleProdukAktif(p.id); setKonfirmasi(false); }} className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-white hover:bg-amber-600">
              Ya, nonaktifkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ModalProduk({
  editing,
  onClose,
}: {
  editing: Produk | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [unit, setUnit] = useState(editing?.unit ?? "pcs");
  const [shelf, setShelf] = useState(String(editing?.shelfLifeDays ?? 2));
  const [err, setErr] = useState("");

  const isEdit = !!editing;

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) { setErr("Nama produk wajib diisi"); return; }
    const days = Math.max(1, parseInt(shelf) || 2);
    if (isEdit) {
      updateProduk(editing.id, { name: trimmed, unit, shelfLifeDays: days });
    } else {
      addProduk(trimmed, unit, days);
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="w-full max-w-sm rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">
            {isEdit ? "Edit Produk" : "Tambah Produk"}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-600">Nama Produk</label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setErr(""); }}
              placeholder="cth. Roti Sobek Kacang"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
              autoFocus
            />
            {err && <p className="mt-1 text-xs text-red-500">{err}</p>}
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-sm font-semibold text-slate-600">Satuan</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
              />
            </div>
            <div className="w-28">
              <label className="mb-1 block text-sm font-semibold text-slate-600">Tahan (hari)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={shelf}
                onChange={(e) => setShelf(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm text-center font-bold focus:border-pahala-green focus:outline-none"
              />
            </div>
          </div>
          <p className="text-xs text-slate-400 -mt-2">
            Exp otomatis dihitung: tanggal produksi + {Math.max(1, parseInt(shelf) || 2)} hari
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={handleSave} className="btn-primary flex-1 flex items-center justify-center gap-1.5">
            <Check className="h-4 w-4" /> Simpan
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Outlet / Lokasi ──────────────────────────────────────────────────────────
function RowOutlet({ o, onEdit }: { o: OutletData; onEdit: (o: OutletData) => void }) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  return (
    <div className={`px-4 py-3 ${!o.aktif ? "opacity-40" : ""}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-700">{o.name}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {o.aktif ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">aktif</span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-400">nonaktif</span>
          )}
          <button onClick={() => onEdit(o)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => o.aktif ? setKonfirmasi(true) : toggleOutletAktif(o.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            {o.aktif ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {konfirmasi && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2">
          <p className="text-xs font-semibold text-amber-700">Nonaktifkan toko ini?</p>
          <div className="flex gap-2">
            <button onClick={() => setKonfirmasi(false)} className="text-xs font-bold text-slate-500 hover:underline">Batal</button>
            <button onClick={() => { toggleOutletAktif(o.id); setKonfirmasi(false); }} className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-white hover:bg-amber-600">
              Ya, nonaktifkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ModalOutlet({
  editing,
  onClose,
}: {
  editing: OutletData | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [err, setErr] = useState("");
  const isEdit = !!editing;

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) { setErr("Nama toko wajib diisi"); return; }
    if (isEdit) updateOutlet(editing.id, trimmed);
    else addOutlet(trimmed);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="w-full max-w-sm rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">
            {isEdit ? "Edit Toko" : "Tambah Toko"}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-600">Nama Toko / Outlet</label>
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setErr(""); }}
            placeholder="cth. Outlet Sudirman"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
            autoFocus
          />
          {err && <p className="mt-1 text-xs text-red-500">{err}</p>}
        </div>
        <div className="mt-6 flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={handleSave} className="btn-primary flex-1 flex items-center justify-center gap-1.5">
            <Check className="h-4 w-4" /> Simpan
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MasterPage() {
  const { user } = useCurrentUser();
  const { all: allProduk } = useProduk();
  const { all: allOutlet } = useOutlets();
  const [editing, setEditing] = useState<Produk | null | "new">(null);
  const [editingOutlet, setEditingOutlet] = useState<OutletData | null | "new">(null);

  const canAccess = hasAny(user, ["master.produk", "master.lokasi"]);
  const canLokasi = hasAny(user, ["master.lokasi"]);
  const canKaryawan = hasAny(user, ["karyawan.kelola"]);
  if (!canAccess) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="card max-w-sm w-full text-center py-10">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            <Package className="h-6 w-6 text-slate-400" />
          </div>
          <p className="font-semibold text-slate-700">Tidak ada akses</p>
          <p className="mt-1 text-sm text-slate-500">
            Akun ini belum diberi izin untuk halaman Master Data. Hubungi Owner untuk mengaturnya.
          </p>
        </div>
      </div>
    );
  }

  const aktifProduk = allProduk.filter((p) => p.aktif);
  const nonaktifProduk = allProduk.filter((p) => !p.aktif);
  const aktifOutlet = allOutlet.filter((o) => o.aktif);
  const nonaktifOutlet = allOutlet.filter((o) => !o.aktif);

  return (
    <div className="page-content space-y-8">
      <h1 className="h-title text-2xl md:text-3xl">Master Data</h1>

      {/* ── Produk ─────────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="sec-title flex items-center gap-2 mb-0">
            <Package className="h-4 w-4 text-pahala-green" /> Produk
          </h2>
          <button
            onClick={() => setEditing("new")}
            className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
          >
            <Plus className="h-4 w-4" /> Tambah
          </button>
        </div>
        <p className="text-xs text-slate-400 -mt-1">
          Produk aktif muncul di semua form produksi, kirim, dan opname.
        </p>

        {aktifProduk.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-400">Belum ada produk aktif.</div>
        ) : (
          <div className="card flush divide-y divide-black/5">
            {aktifProduk.map((p) => (
              <RowProduk key={p.id} p={p} onEdit={(x) => setEditing(x)} />
            ))}
          </div>
        )}
        {nonaktifProduk.length > 0 && (
          <div className="card flush divide-y divide-black/5 opacity-50">
            {nonaktifProduk.map((p) => (
              <RowProduk key={p.id} p={p} onEdit={(x) => setEditing(x)} />
            ))}
          </div>
        )}
      </section>

      {/* ── Lokasi / Toko ──────────────────────────────────────── */}
      {canLokasi && <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="sec-title flex items-center gap-2 mb-0">
            <MapPin className="h-4 w-4 text-pahala-indigo" /> Lokasi / Toko
          </h2>
          <button
            onClick={() => setEditingOutlet("new")}
            className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
          >
            <Plus className="h-4 w-4" /> Tambah
          </button>
        </div>
        <p className="text-xs text-slate-400 -mt-1">
          Outlet aktif muncul di form kirim, tarikan, dan opname.
        </p>

        {aktifOutlet.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-400">Belum ada outlet aktif.</div>
        ) : (
          <div className="card flush divide-y divide-black/5">
            {aktifOutlet.map((o) => (
              <RowOutlet key={o.id} o={o} onEdit={(x) => setEditingOutlet(x)} />
            ))}
          </div>
        )}
        {nonaktifOutlet.length > 0 && (
          <div className="card flush divide-y divide-black/5 opacity-50">
            {nonaktifOutlet.map((o) => (
              <RowOutlet key={o.id} o={o} onEdit={(x) => setEditingOutlet(x)} />
            ))}
          </div>
        )}
      </section>}

      {/* ── Karyawan shortcut ──────────────────────────────────── */}
      {canKaryawan && <section className="space-y-2">
        <h2 className="sec-title">Karyawan</h2>
        <Link
          href="/pengguna"
          className="card flex items-center justify-between px-4 py-3 hover:bg-slate-50"
        >
          <span className="font-semibold text-slate-700">Kelola Pengguna & Peran</span>
          <span className="text-sm text-pahala-green">Buka →</span>
        </Link>
      </section>}

      {/* Modal produk */}
      {editing !== null && (
        <ModalProduk
          editing={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}

      {/* Modal outlet */}
      {editingOutlet !== null && (
        <ModalOutlet
          editing={editingOutlet === "new" ? null : editingOutlet}
          onClose={() => setEditingOutlet(null)}
        />
      )}
    </div>
  );
}
