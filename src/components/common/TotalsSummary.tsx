import type { ReactNode } from "react";

type TotalItem = { label: string; value: ReactNode; className?: string; labelClassName?: string; valueClassName?: string };

export function TotalsSummary({ items }: { items: [TotalItem] | [TotalItem, TotalItem] | [TotalItem, TotalItem, TotalItem] }) {
  return (
    <div className="flex justify-end">
      <div className={`grid w-max max-w-full grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white ${items.length === 2 ? "sm:grid-cols-2" : items.length === 3 ? "sm:grid-cols-3" : ""}`}>
        {items.map((item, index) => (
          <div key={item.label} className={`min-w-36 px-4 py-3 text-right ${index < items.length - 1 ? "border-b border-slate-200 sm:border-b-0 sm:border-r" : ""} ${item.className ?? ""}`}>
            <p className={`text-[11px] font-semibold uppercase tracking-wide ${item.labelClassName ?? "text-slate-500"}`}>{item.label}</p>
            <p className={`text-xl font-semibold ${item.valueClassName ?? (index === items.length - 1 ? "text-slate-900" : "text-slate-800")}`}>{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
