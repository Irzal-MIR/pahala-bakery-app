"use client";

import { MapPin } from "lucide-react";
import { useOutlets } from "@/lib/outlets";
import { setSessionOutlet } from "@/lib/session-outlet";
import type { AppUser } from "@/lib/users-store";

export default function OutletPickerSheet({ user }: { user: AppUser }) {
  const { aktif: outlets } = useOutlets();
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-black/60 backdrop-blur-sm md:justify-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white px-6 pb-10 pt-6 shadow-2xl md:rounded-2xl md:pb-8">
        {/* Handle bar (mobile) */}
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-black/10 md:hidden" />

        <div className="mb-6 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-pahala-green/10">
            <MapPin className="h-7 w-7 text-pahala-green" />
          </span>
          <h2 className="mt-3 text-xl font-extrabold text-pahala-green-dark">
            Halo, {user.name.split(" ")[0]}!
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Kamu bertugas di outlet mana hari ini?
          </p>
        </div>

        <div className="space-y-3">
          {outlets.map((o) => (
            <button
              key={o.id}
              onClick={() => setSessionOutlet(user.id, o.id, o.name)}
              className="flex w-full items-center justify-between rounded-xl border-2 border-transparent bg-slate-50 px-5 py-4 text-left font-bold text-pahala-green-dark transition hover:border-pahala-green hover:bg-pahala-green/5 active:scale-[.98]"
            >
              <span className="text-base">{o.name}</span>
              <span className="text-xs font-semibold text-slate-400">Pilih →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
