"use client";

import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

const SESSION_KEY = "pahala_session_v2";
export const DEFAULT_PIN = "123456";

// ── Session (tetap di localStorage — per-device by design) ───────────────────

type Session = { userId: string };

const subs = new Set<() => void>();
const emit = () => {
  subs.forEach((f) => f());
  if (typeof window !== "undefined") window.dispatchEvent(new Event("pahala-auth"));
};

function readSession(): Session | null {
  try { const s = localStorage.getItem(SESSION_KEY); return s ? JSON.parse(s) : null; }
  catch { return null; }
}

export function getSession(): Session | null { return readSession(); }

export function login(userId: string) {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ userId })); } catch {}
  emit();
}

export function logout() {
  try { localStorage.removeItem(SESSION_KEY); } catch {}
  emit();
}

export function subscribeAuth(f: () => void) {
  subs.add(f); return () => subs.delete(f);
}

const sessionSnap  = () => { try { return localStorage.getItem(SESSION_KEY) || ""; } catch { return ""; } };
const sessionServer = () => "";
const subscribe    = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export function useSession(): Session | null {
  const raw = useSyncExternalStore(subscribe, sessionSnap, sessionServer);
  if (!raw) return null;
  try { return JSON.parse(raw) as Session; } catch { return null; }
}

// ── PIN (Supabase) ────────────────────────────────────────────────────────────

export async function getPin(userId: string): Promise<string> {
  const { data } = await supabase.from("app_pins").select("pin").eq("user_id", userId).single();
  return data?.pin ?? DEFAULT_PIN;
}

export async function checkPin(userId: string, pin: string): Promise<boolean> {
  const stored = await getPin(userId);
  return stored === pin;
}

export async function setPin(userId: string, newPin: string): Promise<void> {
  await supabase.from("app_pins").upsert({ user_id: userId, pin: newPin });
}
