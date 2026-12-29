"use client";

import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { NAV, MOBILE_MAIN, canOpen } from "@/components/nav";
import { useCurrentUser } from "@/lib/users-store";

export default function Lainnya() {
  const { user } = useCurrentUser();
  const rest = NAV.filter((n) => !MOBILE_MAIN.includes(n.href) && canOpen(user, n));
  return (
    <>
      <PageHeader title="Lainnya" desc="Menu tambahan" icon={LayoutGrid} />
      <div className="grid grid-cols-2 gap-3">
        {rest.map((n) => {
          const Icon = n.icon;
          return (
            <Link key={n.href} href={n.href} className="tile" style={{ ["--c" as string]: n.color }}>
              <Icon className="ic h-8 w-8" strokeWidth={2} />
              <span>{n.label}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
