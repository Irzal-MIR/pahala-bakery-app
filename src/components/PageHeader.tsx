import type { LucideIcon } from "lucide-react";

export default function PageHeader({ title, desc, icon: Icon, color }: { title: string; desc?: string; icon?: LucideIcon; color?: string }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      {Icon && <span className="icon-chip" style={{ ["--c" as string]: color }}><Icon className="h-6 w-6" strokeWidth={2.2} /></span>}
      <div>
        <h1 className="h-title text-2xl md:text-3xl">{title}</h1>
        {desc && <p className="muted text-sm font-semibold md:text-base">{desc}</p>}
      </div>
    </div>
  );
}
