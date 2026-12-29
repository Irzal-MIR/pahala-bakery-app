"use client";

import { useOpname, SHIFTS } from "@/lib/opname-store";
import { useOutlets } from "@/lib/outlets";
import { useCurrentUser } from "@/lib/users-store";
import { useSessionOutlet } from "@/lib/session-outlet";
import { needsOutletPick } from "@/lib/outlets";

export default function StokStatusGrid() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);
  const { todayForOutlet } = useOpname();
  const { aktif: allOutlets } = useOutlets();

  // CREW_OUTLET hanya melihat outlet mereka sendiri
  const outlets = isCrewRole && sessionOutlet
    ? allOutlets.filter((o) => o.id === sessionOutlet.outletId)
    : allOutlets;

  return (
    <div className="card flush divide-y divide-black/5">
      {outlets.map((outlet) => {
        const doneShifts = new Set(todayForOutlet(outlet.id).map((e) => e.shift));
        const isComplete = doneShifts.has("BUKA") && doneShifts.has("TUTUP");

        return (
          <div key={outlet.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold">{outlet.name}</span>
              {isComplete && (
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-600">
                  Lengkap
                </span>
              )}
            </div>
            <div className="flex gap-1.5">
              {SHIFTS.map((s) => (
                <span
                  key={s.id}
                  title={`${s.label} · ${s.jam}`}
                  className={`shift ${doneShifts.has(s.id) ? "on" : ""} ${s.optional && !doneShifts.has(s.id) ? "opacity-40" : ""}`}
                >
                  {s.label}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
