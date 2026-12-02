"use client";

import { cn } from "cn";
import { statusOptions, type StatusKind } from "./status";

/** Selector múltiple de estados en forma de chips. Vacío = todos. */
export function StatusChips<T extends string>({
  kind,
  value,
  onChange,
  label,
}: {
  kind: StatusKind;
  value: T[];
  onChange: (value: T[]) => void;
  label?: string;
}) {
  const options = statusOptions(kind) as { value: T; label: string }[];
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {label && <span className="mr-1 text-xs font-medium text-muted-foreground">{label}</span>}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => toggle(o.value)}
          aria-pressed={value.includes(o.value)}
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-xs transition-colors hover:bg-muted",
            value.includes(o.value) && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {o.label}
        </button>
      ))}
      {value.length > 0 && (
        <button type="button" onClick={() => onChange([])} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
          Limpiar
        </button>
      )}
    </div>
  );
}

export const toOptionalNumber = (v: string): number | undefined => {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) ? n : undefined;
};
