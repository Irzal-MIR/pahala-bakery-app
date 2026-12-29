import { isOwnerLevel, type RoleId } from "./roles";

export const PERM_GROUPS = [
  { id: "produksi", label: "Produksi", perms: [
    { id: "produksi.catat", label: "Catat produksi" },
    { id: "produksi.gagal", label: "Catat produk gagal (dengan alasan)" },
    { id: "produksi.riwayat", label: "Lihat riwayat produksi" },
  ] },
  { id: "kirim", label: "Kirim", perms: [
    { id: "kirim.catat", label: "Catat pengiriman ke outlet" },
    { id: "kirim.terima", label: "Terima kiriman" },
  ] },
  { id: "stok", label: "Stok", perms: [
    { id: "stok.opname", label: "Opname stok (buka / ganti / tutup)" },
    { id: "stok.lihat_sendiri", label: "Lihat stok outlet sendiri" },
    { id: "stok.lihat_semua", label: "Lihat stok semua outlet (tanpa mengubah)" },
  ] },
  { id: "tarikan", label: "Tarikan", perms: [
    { id: "tarikan.catat", label: "Catat tarikan" },
  ] },
  { id: "exp", label: "Kedaluwarsa", perms: [
    { id: "exp.lihat", label: "Lihat Cek Exp" },
  ] },
  { id: "master", label: "Master Data", perms: [
    { id: "master.produk", label: "Kelola produk" },
    { id: "master.lokasi", label: "Kelola lokasi" },
  ] },
  { id: "karyawan", label: "Karyawan", perms: [
    { id: "karyawan.kelola", label: "Tambah & kelola karyawan" },
  ] },
] as const;

export type PermId = (typeof PERM_GROUPS)[number]["perms"][number]["id"];
export const ALL_PERMS = PERM_GROUPS.flatMap((g) => g.perms.map((p) => p.id)) as PermId[];

// Centang awal per peran — Owner bisa mengubahnya per orang.
export const DEFAULT_PERMS: Record<RoleId, PermId[]> = {
  SUPER_ADMIN: ALL_PERMS,
  OWNER: ALL_PERMS,
  KEPALA_BAKER: ["produksi.catat", "produksi.gagal", "produksi.riwayat", "stok.lihat_semua", "master.produk"],
  ASST_KEPALA_BAKER: ["produksi.catat", "produksi.gagal", "produksi.riwayat", "stok.lihat_semua", "master.produk"],
  KEPALA_CREW: ["kirim.catat", "kirim.terima", "stok.opname", "stok.lihat_semua", "tarikan.catat", "exp.lihat", "master.produk", "master.lokasi", "karyawan.kelola"],
  CREW_OUTLET: ["kirim.catat", "kirim.terima", "stok.opname", "stok.lihat_sendiri", "tarikan.catat"],
};

export const hasAny = (u: { role: RoleId; perms: readonly PermId[] }, need?: readonly PermId[]) =>
  !need || need.length === 0 || isOwnerLevel(u.role) || need.some((p) => u.perms.includes(p));
