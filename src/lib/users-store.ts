"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabase";
import { subscribeAuth, DEFAULT_PIN } from "./auth-store";
import type { RoleId } from "./roles";
import { DEFAULT_PERMS, type PermId } from "./permissions";

export type AppUser = {
  id: string;
  name: string;
  username: string;
  role: RoleId;
  placement: string;
  perms: PermId[];
  active: boolean;
};

const SEED: AppUser = {
  id: "seed-owner",
  name: "Pak Irzal",
  username: "irzal",
  role: "SUPER_ADMIN",
  placement: "Semua lokasi",
  perms: DEFAULT_PERMS.SUPER_ADMIN,
  active: true,
};

// ── Module-level cache (dibagi semua hook) ────────────────────────────────────

let _cache: AppUser[] | null = null;
const _subs = new Set<(users: AppUser[]) => void>();

function mapRow(row: Record<string, unknown>): AppUser {
  const role = row.role as RoleId;
  return {
    id:        row.id as string,
    name:      row.name as string,
    username:  row.username as string,
    role,
    placement: (row.placement as string) ?? "",
    perms:     (row.perms as PermId[]) ?? DEFAULT_PERMS[role],
    active:    row.active as boolean,
  };
}

async function fetchAll(): Promise<AppUser[]> {
  const { data, error } = await supabase.from("app_users").select("*").order("created_at");
  if (error || !data) return _cache ?? [SEED];
  return data.map(mapRow);
}

function notifySubs(users: AppUser[]) {
  _subs.forEach((f) => f(users));
}

// Realtime subscription tunggal (satu per session browser)
let _realtimeReady = false;
function ensureRealtime() {
  if (_realtimeReady || typeof window === "undefined") return;
  _realtimeReady = true;
  supabase
    .channel("app_users_global")
    .on("postgres_changes", { event: "*", schema: "public", table: "app_users" }, async () => {
      const data = await fetchAll();
      _cache = data;
      notifySubs(data);
    })
    .subscribe();
}

// ── load() — dipakai halaman login ───────────────────────────────────────────

export async function load(): Promise<AppUser[]> {
  if (_cache) return _cache;
  const users = await fetchAll();
  _cache = users;
  return users;
}

// ── useUsers() ────────────────────────────────────────────────────────────────

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `u-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function useUsers() {
  const [users, setUsers] = useState<AppUser[]>(_cache ?? []);
  const [ready, setReady] = useState(_cache !== null);

  useEffect(() => {
    ensureRealtime();

    // Load awal
    fetchAll().then((data) => {
      _cache = data;
      setUsers(data);
      setReady(true);
    });

    // Dengarkan perubahan dari hook lain
    const handler = (data: AppUser[]) => setUsers(data);
    _subs.add(handler);
    return () => { _subs.delete(handler); };
  }, []);

  const add = useCallback(async (u: Omit<AppUser, "id" | "active">) => {
    const id = newId();
    await supabase.from("app_users").insert({ ...u, id, active: true });
    await supabase.from("app_pins").insert({ user_id: id, pin: DEFAULT_PIN });
    const data = await fetchAll();
    _cache = data;
    setUsers(data);
    notifySubs(data);
  }, []);

  const update = useCallback(async (id: string, patch: Partial<AppUser>) => {
    await supabase.from("app_users").update(patch).eq("id", id);
    const data = await fetchAll();
    _cache = data;
    setUsers(data);
    notifySubs(data);
  }, []);

  return { users, ready, add, update };
}

// ── useCurrentUser() ──────────────────────────────────────────────────────────

const SESSION_KEY = "pahala_session_v2";

function readUserId(): string {
  if (typeof window === "undefined") return "";
  try {
    const s = localStorage.getItem(SESSION_KEY);
    return s ? (JSON.parse(s) as { userId: string }).userId : "";
  } catch { return ""; }
}

export function useCurrentUser() {
  const { users, ready } = useUsers();
  const [userId, setUserId] = useState(readUserId);

  useEffect(() => {
    // Update saat login/logout
    const handler = () => setUserId(readUserId());
    window.addEventListener("pahala-auth", handler);
    return () => window.removeEventListener("pahala-auth", handler);
  }, []);

  const user =
    users.find((u) => u.id === userId && u.active) ??
    users.find((u) => (u.role === "SUPER_ADMIN" || u.role === "OWNER") && u.active) ??
    SEED;

  return { user, ready };
}
