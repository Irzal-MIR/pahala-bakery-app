"use client";

import { type ReactNode } from "react";
import { useCurrentUser } from "@/lib/users-store";
import { isOwnerLevel } from "@/lib/roles";
import OwnerDashboard from "@/components/OwnerDashboard";

interface Props {
  sapaan: string;
  tanggal: string;
  children: ReactNode; // konten beranda default (non-owner)
}

export default function BerandaShell({ sapaan, tanggal, children }: Props) {
  const { user } = useCurrentUser();
  const isOwner = isOwnerLevel(user.role);

  return (
    <div className="space-y-6">
      {/* Hero selalu tampil */}
      <section className="hero">
        <p className="text-sm font-bold opacity-80">{tanggal}</p>
        <h1 className="h-title mt-0.5 text-2xl md:text-4xl">{sapaan}, {isOwner ? user.name.split(" ")[0] : "tim Pahala"}</h1>
      </section>

      {isOwner ? <OwnerDashboard /> : children}
    </div>
  );
}
