"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Package, Pencil, Check, X, Eye, EyeOff, MapPin, Upload, Download } from "lucide-react";
import { useProduk, addProduk, updateProduk, toggleProdukAktif, groupByCategory } from "@/lib/produk-store";
import type { Produk } from "@/lib/produk-store";
import { useOutlets, addOutlet, updateOutlet, toggleOutletAktif } from "@/lib/outlet-store";
import type { OutletData } from "@/lib/outlet-store";
import { useCurrentUser } from "@/lib/users-store";
import { hasAny } from "@/lib/permissions";
import { downloadCSV, parseCSV } from "@/lib/csv-utils";

function RowProduk({ p, onEdit }: { p: Produk; onEdit: (p: Produk) => void }) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  return (
    <div className={`px-4 py-3 ${!p.aktif ? "opacity-40" : ""}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-700">{p.name}</p>
          <p className="text-xs text-slate-400">{p.unit} · tahan {p.shelfLifeDays}h</p>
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
  existingCategories,
}: {
  editing: Produk | null;
  onClose: () => void;
  existingCategories: string[];
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState(editing?.category ?? "");
  const [unit, setUnit] = useState(editing?.unit ?? "pcs");
  const [shelf, setShelf] = useState(String(editing?.shelfLifeDays ?? 2));
  const [err, setErr] = useState("");

  const isEdit = !!editing;

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) { setErr("Nama produk wajib diisi"); return; }
    const days = Math.max(1, parseInt(shelf) || 2);
    if (isEdit) {
      updateProduk(editing.id, { name: trimmed, category: category.trim(), unit, shelfLifeDays: days });
    } else {
      addProduk(trimmed, category.trim(), unit, days);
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

        <datalist id="kategori-list">
          {existingCategories.map((c) => <option key={c} value={c} />)}
        </datalist>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-600">Kategori</label>
            <input
              type="text"
              list="kategori-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="cth. Roti Mucil"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
              autoFocus
            />
            <p className="mt-1 text-xs text-slate-400">Ketik atau pilih kategori yang sudah ada</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-600">Nama Varian / Produk</label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setErr(""); }}
              placeholder="cth. Mucil Coklat"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-pahala-green focus:outline-none"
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
  const [importMsg, setImportMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileProdukRef = useRef<HTMLInputElement>(null);
  const fileOutletRef = useRef<HTMLInputElement>(null);

  function showMsg(type: "ok" | "err", text: string) {
    setImportMsg({ type, text });
    setTimeout(() => setImportMsg(null), 4000);
  }

  // ── Export Produk ──────────────────────────────────────────────
  function exportProduk() {
    const rows: (string | number)[][] = [["kategori", "nama", "satuan", "tahan_hari"]];
    allProduk.forEach((p) => rows.push([p.category || "", p.name, p.unit, p.shelfLifeDays]));
    downloadCSV("pahala_produk.csv", rows);
  }

  // ── Import Produk ──────────────────────────────────────────────
  function handleImportProduk(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileProdukRef.current) return;
    fileProdukRef.current.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      // Deteksi header: baris pertama yang mengandung kata "nama"
      // Deteksi apakah ada kolom kategori (header lama: nama,satuan,tahan_hari; baru: kategori,nama,satuan,tahan_hari)
      const hasKategori = rows[0]?.[0]?.toLowerCase().includes("kategori");
      const startIdx = (rows[0]?.[0]?.toLowerCase().includes("nama") || hasKategori) ? 1 : 0;
      let ok = 0, skip = 0;
      const existing = new Set(allProduk.map((p) => p.name.toLowerCase()));
      for (let i = startIdx; i < rows.length; i++) {
        let kategori = "", nama = "", satuan = "pcs", tahanStr = "2";
        if (hasKategori) {
          [kategori = "", nama = "", satuan = "pcs", tahanStr = "2"] = rows[i];
        } else {
          [nama = "", satuan = "pcs", tahanStr = "2"] = rows[i];
        }
        if (!nama) { skip++; continue; }
        if (existing.has(nama.toLowerCase())) { skip++; continue; }
        const tahan = Math.max(1, parseInt(tahanStr) || 2);
        addProduk(nama, kategori, satuan || "pcs", tahan);
        existing.add(nama.toLowerCase());
        ok++;
      }
      showMsg(ok > 0 ? "ok" : "err", ok > 0
        ? `${ok} produk berhasil ditambahkan${skip > 0 ? `, ${skip} dilewati (duplikat/kosong)` : ""}.`
        : `Tidak ada produk baru. ${skip} baris dilewati (duplikat atau nama kosong).`);
    };
    reader.readAsText(file, "utf-8");
  }

  // ── Export Outlet ──────────────────────────────────────────────
  function exportOutlet() {
    const rows: (string | number)[][] = [["nama"]];
    allOutlet.forEach((o) => rows.push([o.name]));
    downloadCSV("pahala_outlet.csv", rows);
  }

  // ── Import Outlet ──────────────────────────────────────────────
  function handleImportOutlet(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileOutletRef.current) return;
    fileOutletRef.current.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      const startIdx = rows[0]?.[0]?.toLowerCase().includes("nama") ? 1 : 0;
      let ok = 0, skip = 0;
      const existing = new Set(allOutlet.map((o) => o.name.toLowerCase()));
      for (let i = startIdx; i < rows.length; i++) {
        const [nama = ""] = rows[i];
        if (!nama) { skip++; continue; }
        if (existing.has(nama.toLowerCase())) { skip++; continue; }
        addOutlet(nama);
        existing.add(nama.toLowerCase());
        ok++;
      }
      showMsg(ok > 0 ? "ok" : "err", ok > 0
        ? `${ok} outlet berhasil ditambahkan${skip > 0 ? `, ${skip} dilewati (duplikat/kosong)` : ""}.`
        : `Tidak ada outlet baru. ${skip} baris dilewati.`);
    };
    reader.readAsText(file, "utf-8");
  }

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
  const existingCategories = [...new Set(allProduk.map((p) => p.category).filter(Boolean))];
  const groupedAktif = groupByCategory(aktifProduk);
  const aktifOutlet = allOutlet.filter((o) => o.aktif);
  const nonaktifOutlet = allOutlet.filter((o) => !o.aktif);

  return (
    <div className="page-content space-y-8">
      <h1 className="h-title text-2xl md:text-3xl">Master Data</h1>

      {/* Toast import */}
      {importMsg && (
        <div className={`rounded-xl px-4 py-3 text-sm font-semibold ${importMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {importMsg.text}
        </div>
      )}

      {/* Hidden file inputs */}
      <input ref={fileProdukRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportProduk} />
      <input ref={fileOutletRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportOutlet} />

      {/* ── Produk ─────────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="sec-title flex items-center gap-2 mb-0">
            <Package className="h-4 w-4 text-pahala-green" /> Produk
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={exportProduk} title="Export CSV" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100">
              <Download className="h-4 w-4" />
            </button>
            <button onClick={() => fileProdukRef.current?.click()} title="Import CSV" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
            </button>
            <button
              onClick={() => setEditing("new")}
              className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
            >
              <Plus className="h-4 w-4" /> Tambah
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-400 -mt-1">
          Produk aktif muncul di semua form produksi, kirim, dan opname.
        </p>

        {aktifProduk.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-400">Belum ada produk aktif.</div>
        ) : (
          <div className="space-y-3">
            {groupedAktif.map(({ category, items }) => (
              <div key={category}>
                <p className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{category}</p>
                <div className="card flush divide-y divide-black/5">
                  {items.map((p) => (
                    <RowProduk key={p.id} p={p} onEdit={(x) => setEditing(x)} />
                  ))}
                </div>
              </div>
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
          <div className="flex items-center gap-2">
            <button onClick={exportOutlet} title="Export CSV" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100">
              <Download className="h-4 w-4" />
            </button>
            <button onClick={() => fileOutletRef.current?.click()} title="Import CSV" className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
            </button>
            <button
              onClick={() => setEditingOutlet("new")}
              className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
            >
              <Plus className="h-4 w-4" /> Tambah
            </button>
          </div>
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
          existingCategories={existingCategories}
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
