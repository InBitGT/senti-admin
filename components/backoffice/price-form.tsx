"use client";

import { Field } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import type { BillingInterval, FirstChargeMode, PlanPriceInput } from "@/src/types";
import { useState } from "react";

export const INTERVALS: { value: BillingInterval; label: string }[] = [
  { value: "month", label: "Mensual" },
  { value: "year", label: "Anual" },
  { value: "week", label: "Semanal" },
];

export const FIRST_CHARGE_MODES: { value: FirstChargeMode; label: string }[] = [
  { value: "prorate", label: "Prorratear" },
  { value: "full", label: "Cobro completo" },
  { value: "defer", label: "Diferir al ancla" },
];

const optNum = (v: string) => (v.trim() === "" ? undefined : Number(v));

/** Formulario de precio. `advanced` habilita prueba gratis, ancla y reglas de cancelación (solo planes). */
export function PriceForm({
  advanced,
  pending,
  onSubmit,
  onCancel,
}: {
  advanced?: boolean;
  pending: boolean;
  onSubmit: (data: PlanPriceInput) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [count, setCount] = useState("1");
  const [trialInterval, setTrialInterval] = useState<BillingInterval | "">("");
  const [trialCount, setTrialCount] = useState("");
  const [anchorDay, setAnchorDay] = useState("");
  const [firstCharge, setFirstCharge] = useState<FirstChargeMode | "">("");
  const [minPeriods, setMinPeriods] = useState("");
  const [autoCancel, setAutoCancel] = useState("");

  const amountNum = Number(amount);
  const valid = amount.trim() !== "" && Number.isFinite(amountNum) && amountNum >= 0 && Number(count) >= 1;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const data: PlanPriceInput = {
      amount_in_cents: Math.round(amountNum * 100),
      currency: "USD",
      billing_interval: interval,
      billing_interval_count: Number(count) || 1,
    };
    if (advanced) {
      if (trialInterval && trialCount) {
        data.free_trial_interval = trialInterval;
        data.free_trial_interval_count = Number(trialCount);
      }
      data.billing_cycle_anchor_day = optNum(anchorDay);
      if (firstCharge) data.first_charge_mode = firstCharge;
      data.periods_before_allowed_to_cancel = optNum(minPeriods);
      data.periods_before_automatic_cancellation = optNum(autoCancel);
    }
    onSubmit(data);
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Monto (USD)" className="col-span-3 sm:col-span-1">
          <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="29.99" required />
        </Field>
        <Field label="Intervalo">
          <NativeSelect value={interval} onChange={(e) => setInterval(e.target.value as BillingInterval)}>
            {INTERVALS.map((i) => (
              <option key={i.value} value={i.value}>{i.label}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Cada">
          <Input type="number" min={1} value={count} onChange={(e) => setCount(e.target.value)} />
        </Field>
      </div>

      {advanced && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prueba gratis">
              <NativeSelect value={trialInterval} onChange={(e) => setTrialInterval(e.target.value as BillingInterval | "")}>
                <option value="">Sin prueba</option>
                {INTERVALS.map((i) => (
                  <option key={i.value} value={i.value}>{i.label}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Duración de prueba">
              <Input type="number" min={1} value={trialCount} disabled={!trialInterval} onChange={(e) => setTrialCount(e.target.value)} />
            </Field>
            <Field label="Día ancla de cobro" hint="1–28, opcional">
              <Input type="number" min={1} max={28} value={anchorDay} onChange={(e) => setAnchorDay(e.target.value)} />
            </Field>
            <Field label="Primer cobro">
              <NativeSelect value={firstCharge} onChange={(e) => setFirstCharge(e.target.value as FirstChargeMode | "")}>
                <option value="">Por defecto</option>
                {FIRST_CHARGE_MODES.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Periodos mínimos antes de cancelar">
              <Input type="number" min={0} value={minPeriods} onChange={(e) => setMinPeriods(e.target.value)} />
            </Field>
            <Field label="Cancelación automática tras">
              <Input type="number" min={0} value={autoCancel} onChange={(e) => setAutoCancel(e.target.value)} placeholder="periodos" />
            </Field>
          </div>
        </>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" disabled={!valid || pending}>
          {pending && <Spinner />}
          Agregar precio
        </Button>
      </div>
    </form>
  );
}
