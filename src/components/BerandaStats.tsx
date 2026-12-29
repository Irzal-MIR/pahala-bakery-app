"use client";

import { useProduksi } from "@/lib/produksi-store";
import { useTarikan } from "@/lib/tarikan-store";
import { useCurrentUser } from "@/lib/users-store";
import { useSessionOutlet } from "@/lib/session-outlet";
import { needsOutletPick } from "@/lib/outlets";

type StatCard = { label: string; value: string; unit: string; c: string; placeholder?: boolean };

export default function BerandaStats() {
  const { user } = useCurrentUser();
  const isCrewRole = needsOutletPick(user.role);
  const sessionOutlet = useSessionOutlet(user.id);

  const { today: produksiHariIni } = useProduksi();
  const { today: tarikanAll, todayForOutlet } = useTarikan();

  const totalDiproduksi = produksiHariIni.reduce((s, e) => s + e.jumlah, 0);
  const totalTarikan = isCrewRole && sessionOutlet
    ? todayForOutlet(sessionOutlet.outletId).reduce((s, e) => s + e.qty, 0)
    : tarikanAll.reduce((s, e) => s + e.qty, 0);

  const stats: StatCard[] = isCrewRole
    ? [
        // CREW_OUTLET: sembunyikan Diproduksi (bukan urusan mereka)
        { label: "Tarikan",    value: String(totalTarikan), unit: "pcs", c: "#0c2a21" },
        { label: "Dikirim",    value: "—",   unit: "",    c: "#3B3F96", placeholder: true },
        { label: "Dekat exp",  value: "—",   unit: "",    c: "#dc2626", placeholder: true },
      ]
    : [
        { label: "Diproduksi", value: String(totalDiproduksi), unit: "pcs", c: "#F58634" },
        { label: "Tarikan",    value: String(totalTarikan),    unit: "pcs", c: "#0c2a21" },
        { label: "Dikirim",    value: "—",   unit: "",    c: "#3B3F96", placeholder: true },
        { label: "Dekat exp",  value: "—",   unit: "",    c: "#dc2626", placeholder: true },
      ];

  return (
    <div className={`grid gap-4 ${isCrewRole ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4"}`}>
      {stats.map((s) => (
        <div
          key={s.label}
          className={`card stat ${s.placeholder ? "opacity-40" : ""}`}
          style={{ ["--c" as string]: s.c }}
        >
          <p className="muted text-sm font-bold">{s.label}</p>
          <p className="num mt-1">
            {s.value}
            {s.unit && <span className="muted ml-1 text-sm font-semibold">{s.unit}</span>}
          </p>
        </div>
      ))}
    </div>
  );
}
