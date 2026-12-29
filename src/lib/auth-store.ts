"use client";

import { useSyncExternalStore } from "react";

const SESSION_KEY = "pahala_session_v1";
const PINS_KEY    = "pahala_pins_v1";

export const DEFAULT_PIN = "123456";

// ── Session ──────────────────────────────────────────────────────────────────

type Session = { userId: string };

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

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

const sessionSnap = () => {
  try { return localStorage.getItem(SESSION_KEY) || ""; } catch { return ""; }
};
const serverSnap = () => "";
const subscribe  = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export function useSession(): Session | null {
  const raw = useSyncExternalStore(subscribe, sessionSnap, serverSnap);
  if (!raw) return null;
  try { return JSON.parse(raw) as Session; } catch { return null; }
}

// ── PIN ───────────────────────────────────────────────────────────────────────

function loadPins(): Record<string, string> {
  try { const s = localStorage.getItem(PINS_KEY); return s ? JSON.parse(s) : {}; }
  catch { return {}; }
}
function savePins(pins: Record<string, string>) {
  try { localStorage.setItem(PINS_KEY, JSON.stringify(pins)); } catch {}
}

export function getPin(userId: string): string {
  return loadPins()[userId] ?? DEFAULT_PIN;
}

export function checkPin(userId: string, pin: string): boolean {
  return getPin(userId) === pin;
}

export function setPin(userId: string, newPin: string) {
  const pins = loadPins();
  pins[userId] = newPin;
  savePins(pins);
}
