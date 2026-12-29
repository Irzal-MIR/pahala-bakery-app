"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LayoutGrid, Lock, MapPin, LogOut } from "lucide-react";
import { useState } from "react";
import { NAV, MOBILE_MAIN, canOpen } from "./nav";
import { useCurrentUser } from "@/lib/users-store";
import { useSession, logout } from "@/lib/auth-store";
import { isOwnerLevel } from "@/lib/roles";
import OutletPickerSheet from "./OutletPickerSheet";
import { needsOutletPick } from "@/lib/outlets";
import { useSessionOutlet, clearSessionOutlet } from "@/lib/session-outlet";
import { useKonfirmasiNotif } from "@/lib/notif-store";

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

function Brand({ size = 40, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Image src="/logo.png" alt="Pahala Bakery" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} priority />
      <div className={`leading-tight ${compact ? "hidden lg:block" : ""}`}>
        <p className="brand-name text-lg">Pahala Bakery</p>
        <p className="text-[11px] font-semibold" style={{ color: "#3B3F96" }}>Tersaji Demi Keberkahan</p>
      </div>
    </div>
  );
}

function OutletBadge({ userId }: { userId: string }) {
  const outlet = useSessionOutlet(userId);
  if (!outlet) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl bg-pahala-green/10 px-3 py-2">
      <MapPin className="h-4 w-4 shrink-0 text-pahala-green" />
      <span className="flex-1 text-sm font-bold text-pahala-green-dark">{outlet.outletName}</span>
      <button onClick={() => clearSessionOutlet()} className="text-xs font-semibold text-slate-400 hover:text-red-500">Ganti</button>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const session = useSession();
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Guard: redirect ke login kalau belum ada session (hanya setelah hydration)
  useEffect(() => {
    if (mounted && session === null) router.replace("/login");
  }, [mounted, session, router]);
  const sessionOutlet = useSessionOutlet(user.id);
  const showPicker = isCrewRole && !sessionOutlet;

  // Notif kiriman pending: crew outlet → hanya outletnya; kepala crew/owner → semua
  const isKepalaCrewOrOwner = user.role === "KEPALA_CREW" || isOwnerLevel(user.role);
  const filterOutlet = isCrewRole ? sessionOutlet?.outletId : undefined;
  const pendingNotif = useKonfirmasiNotif(isKepalaCrewOrOwner ? undefined : filterOutlet);
  const notifCount = pendingNotif.length;

  const menu = NAV.filter((n) => canOpen(user, n));
  const mobileItems = menu.filter((n) => MOBILE_MAIN.includes(n.href));
  const hasMore = menu.some((n) => !MOBILE_MAIN.includes(n.href));
  const moreActive = !MOBILE_MAIN.some((h) => isActive(path, h)) && menu.length > 0;
  const cols = mobileItems.length + (hasMore ? 1 : 0);

  // Halaman yang sedang dibuka: cek izin
  const current = NAV.filter((n) => isActive(path, n.href)).sort((a, b) => b.href.length - a.href.length)[0];
  const blocked = current && !canOpen(user, current);

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar: ikon saja di tablet, penuh di laptop */}
      <aside className="side">
        <div className="mb-6 flex justify-center lg:justify-start"><Brand compact /></div>
        {isCrewRole && <div className="hidden lg:block"><OutletBadge userId={user.id} /></div>}
        <nav className="space-y-1">
          {menu.map((n) => {
            const Icon = n.icon;
            const showBadge = n.href === "/kirim" && notifCount > 0;
            return (
              <Link key={n.href} href={n.href} title={n.label} className={`side-item ${isActive(path, n.href) ? "on" : ""}`} style={{ ["--c" as string]: n.color }}>
                <span className="relative shrink-0">
                  <Icon className="si h-5 w-5" />
                  {showBadge && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">{notifCount > 9 ? "9+" : notifCount}</span>}
                </span>
                <span className="side-label">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User info + logout di sidebar */}
        <div className="mt-auto hidden md:block pt-4 border-t border-black/5">
          <div className="flex items-center gap-2 px-2 py-2">
            <div className="hidden lg:flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-bold text-slate-700">{user.name}</span>
              <span className="truncate text-xs text-slate-400">{user.role.replace(/_/g, " ")}</span>
            </div>
            <button
              onClick={() => { logout(); router.replace("/login"); }}
              title="Keluar"
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header HP */}
        <header className="mhead px-4 py-3 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <Brand size={38} />
            {isCrewRole && sessionOutlet && (
              <button onClick={() => clearSessionOutlet()} className="flex items-center gap-1.5 rounded-full bg-pahala-green/10 px-3 py-1.5 text-xs font-bold text-pahala-green-dark">
                <MapPin className="h-3.5 w-3.5" />
                {sessionOutlet.outletName}
              </button>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-8 md:pb-10">
          {blocked ? (
            <div className="card mx-auto mt-10 max-w-md text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100"><Lock className="h-6 w-6 text-slate-500" /></span>
              <h1 className="mt-3 text-xl font-bold">Tidak ada akses</h1>
              <p className="muted mt-1 text-sm">Akun ini belum diberi izin untuk halaman {current.label}. Hubungi Owner untuk mengaturnya.</p>
            </div>
          ) : children}
        </main>
      </div>

      {/* Menu bawah HP */}
      <nav className="bnav fixed inset-x-0 bottom-0 z-30 grid p-1 pb-[max(.25rem,env(safe-area-inset-bottom))] md:hidden" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {mobileItems.map((n) => {
          const Icon = n.icon;
          const showBadge = n.href === "/kirim" && notifCount > 0;
          return (
            <Link key={n.href} href={n.href} className={`bn ${isActive(path, n.href) ? "on" : ""}`}>
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={2.2} />
                {showBadge && <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">{notifCount > 9 ? "9+" : notifCount}</span>}
              </span>
              {n.label}
            </Link>
          );
        })}
        {hasMore && (
          <Link href="/lainnya" className={`bn ${moreActive ? "on" : ""}`}>
            <LayoutGrid className="h-5 w-5" strokeWidth={2.2} /> Lainnya
          </Link>
        )}
      </nav>

      {showPicker && <OutletPickerSheet user={user} />}
    </div>
  );
}
