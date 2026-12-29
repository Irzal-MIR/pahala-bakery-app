import { Home, ChefHat, Truck, Undo2, ClipboardList, Hourglass, Settings, Users, History, BarChart2, UserCircle, type LucideIcon } from "lucide-react";
import { hasAny, type PermId } from "@/lib/permissions";
import { isOwnerLevel } from "@/lib/roles";
import type { AppUser } from "@/lib/users-store";

export type NavItem = {
  href: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  color: string; // warna identitas menu (hex)
  need?: PermId[]; // salah satu izin ini cukup untuk membuka menu
  ownerOnly?: boolean;
};

export const NAV: NavItem[] = [
  { href: "/", label: "Beranda", desc: "Ringkasan hari ini", icon: Home, color: "#00A859" },
  { href: "/produksi", label: "Produksi", desc: "Catat roti jadi & produk gagal", icon: ChefHat, color: "#F58634", need: ["produksi.catat", "produksi.gagal", "produksi.riwayat"] },
  { href: "/kirim", label: "Kirim", desc: "Kirim & terima antar lokasi", icon: Truck, color: "#3B3F96", need: ["kirim.catat", "kirim.terima"] },
  { href: "/tarikan", label: "Tarikan", desc: "Catat roti yang ditarik", icon: Undo2, color: "#0c2a21", need: ["tarikan.catat"] },
  { href: "/stok", label: "Stok & Opname", desc: "Buka · Ganti · Tutup", icon: ClipboardList, color: "#00A859", need: ["stok.opname", "stok.lihat_sendiri", "stok.lihat_semua"] },
  { href: "/exp", label: "Cek Exp", desc: "Roti mendekati kedaluwarsa", icon: Hourglass, color: "#F58634", need: ["exp.lihat"] },
  { href: "/pengguna", label: "Pengguna", desc: "Akun, peran & izin", icon: Users, color: "#3B3F96", need: ["karyawan.kelola"] },
  { href: "/laporan", label: "Laporan", desc: "Statistik produksi & tarikan", icon: BarChart2, color: "#3B3F96", ownerOnly: true },
  { href: "/riwayat", label: "Riwayat", desc: "Log semua aktivitas", icon: History, color: "#64748b" },
  { href: "/master", label: "Master Data", desc: "Produk, lokasi", icon: Settings, color: "#64748b", need: ["master.produk", "master.lokasi"] },
  { href: "/lainnya/ganti-pin", label: "Akun Saya", desc: "Ganti username & PIN login", icon: UserCircle, color: "#64748b" },
];

export const canOpen = (u: Pick<AppUser, "role" | "perms">, n: NavItem) =>
  n.ownerOnly ? isOwnerLevel(u.role) : hasAny(u, n.need);

// Menu utama di bottom bar HP; sisanya lewat "Lainnya"
export const MOBILE_MAIN = ["/", "/produksi", "/kirim", "/stok"];
