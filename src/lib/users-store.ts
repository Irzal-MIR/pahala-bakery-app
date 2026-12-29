"use client";

import { useSyncExternalStore } from "react";
import type { RoleId } from "./roles";
import { DEFAULT_PERMS, type PermId } from "./permissions";

export type AppUser = {
  id: string;
  name: string;
  username: string;
  role: RoleId;
  placement: string; // penempatan: Central Kitchen / outlet
  perms: PermId[]; // izin tugas, dipilih Owner
  active: boolean;
};

// SEMENTARA: disimpan di browser (localStorage). Diganti Supabase (tabel profiles) di tahap berikutnya.
const KEY = "pahala_users_v1";
const SEED: AppUser[] = [
  { id: "seed-owner",        name: "Pak Irzal",   username: "irzal",   role: "SUPER_ADMIN",        placement: "Semua lokasi",  perms: DEFAULT_PERMS.SUPER_ADMIN,        active: true },
  { id: "seed-kcrew",        name: "Ahmad KC",    username: "ahmad",   role: "KEPALA_CREW",         placement: "Central Kitchen", perms: DEFAULT_PERMS.KEPALA_CREW,       active: true },
  { id: "seed-kbaker",       name: "Budi Baker",  username: "budi",    role: "KEPALA_BAKER",        placement: "Central Kitchen", perms: DEFAULT_PERMS.KEPALA_BAKER,      active: true },
  { id: "seed-asstbaker",    name: "Rina Asst",   username: "rina",    role: "ASST_KEPALA_BAKER",   placement: "Central Kitchen", perms: DEFAULT_PERMS.ASST_KEPALA_BAKER, active: true },
  { id: "seed-crew1",        name: "Siti Crew",   username: "siti",    role: "CREW_OUTLET",         placement: "Outlet A",     perms: DEFAULT_PERMS.CREW_OUTLET,        active: true },
];

// crypto.randomUUID hanya ada di koneksi aman (https/localhost); cadangan untuk akses lewat alamat IP
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `u-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const SERVER_USERS: AppUser[] = [];
let cache: AppUser[] | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export function load(): AppUser[] {
  if (cache) return cache;
  let stored: AppUser[] = [];
  try { const s = localStorage.getItem(KEY); if (s) stored = JSON.parse(s); } catch {}
  // Merge: seed users always present, localStorage users override/extend
  const seedById = new Map(SEED.map((u) => [u.id, u]));
  const storedIds = new Set(stored.map((u) => u.id));
  const merged = [
    // Stored users, with role synced from seed if the user exists in seed (seed role is authoritative)
    ...stored.map((u) => seedById.has(u.id) ? { ...u, role: seedById.get(u.id)!.role } : u),
    ...SEED.filter((u) => !storedIds.has(u.id)),
  ];
  // Deduplicate by username — keep first occurrence (localStorage takes precedence over seed)
  const seenUsernames = new Set<string>();
  const deduped = merged.filter((u) => {
    if (seenUsernames.has(u.username)) return false;
    seenUsernames.add(u.username);
    return true;
  });
  cache = deduped.map((u) => ({ ...u, perms: u.perms ?? DEFAULT_PERMS[u.role] }));
  return cache;
}
function persist(next: AppUser[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  emit();
}

export function useUsers() {
  const users = useSyncExternalStore(subscribe, load, () => SERVER_USERS);
  return {
    users,
    ready: users !== SERVER_USERS,
    add: (u: Omit<AppUser, "id" | "active">) => persist([...load(), { ...u, id: newId(), active: true }]),
    update: (id: string, patch: Partial<AppUser>) => persist(load().map((u) => (u.id === id ? { ...u, ...patch } : u))),
  };
}

const SESSION_KEY = "pahala_session_v1";
const sessionSnap = () => { try { const s = localStorage.getItem(SESSION_KEY); if (!s) return ""; return (JSON.parse(s) as { userId: string }).userId; } catch { return ""; } };

export function useCurrentUser() {
  const { users, ready } = useUsers();
  const userId = useSyncExternalStore(subscribe, sessionSnap, () => "");
  const user =
    users.find((u) => u.id === userId && u.active) ??
    users.find((u) => (u.role === "SUPER_ADMIN" || u.role === "OWNER") && u.active) ??
    SEED[0];
  return { user, ready };
}
