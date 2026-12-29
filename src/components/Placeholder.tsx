import { Sparkles } from "lucide-react";
import PageHeader from "./PageHeader";
import { NAV } from "./nav";

export default function Placeholder({ href, items }: { href: string; items: string[] }) {
  const nav = NAV.find((n) => n.href === href)!;
  return (
    <>
      <PageHeader title={nav.label} desc={nav.desc} icon={nav.icon} color={nav.color} />
      <div className="card">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-black/5 px-2 py-1 text-xs font-extrabold"><Sparkles className="h-3.5 w-3.5" /> Segera hadir</span>
        <p className="muted mt-3 text-sm font-bold">Halaman ini akan berisi:</p>
        <ul className="mt-3 space-y-2">
          {items.map((i, idx) => (
            <li key={i} className="flex items-center gap-3 rounded-lg bg-black/[0.04] p-3 text-sm font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-extrabold" style={{ color: nav.color }}>{idx + 1}</span>
              {i}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
