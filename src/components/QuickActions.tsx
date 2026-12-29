"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NAV, canOpen } from "./nav";
import { useCurrentUser } from "@/lib/users-store";

const ORDER = ["/produksi", "/kirim", "/tarikan", "/stok"];

export default function QuickActions() {
  const { user } = useCurrentUser();
  const items = ORDER.map((h) => NAV.find((n) => n.href === h)!).filter((n) => canOpen(user, n));
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="sec-title">Catat sekarang</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((q) => {
          const Icon = q.icon;
          return (
            <Link key={q.href} href={q.href} className="tile" style={{ ["--c" as string]: q.color }}>
              <Icon className="ic h-9 w-9" strokeWidth={2} />
              <span className="flex items-center justify-between text-base md:text-lg">{q.label} <ChevronRight className="h-5 w-5 opacity-60" /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
