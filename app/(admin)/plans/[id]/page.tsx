"use client";

import { FIRST_CHARGE_MODES, PriceForm } from "@/components/backoffice/price-form";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { DescriptionList, ErrorState, Field, LoadingRows, PageHeader, QueryView } from "@/components/common/page";
import { ActiveBadge, StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDuration, formatInterval, formatMoney } from "@/lib/format";
import { qk, useAddons, useBusinessTypes, useModuleCatalog, usePlan, usePlans } from "@/src/hooks";
import { planService } from "@/src/service";
import type { FirstChargeMode, LimitKey, Plan, PlanLimitInput, PlanPrice, PlanUpdateInput } from "@/src/types";
import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon, CalendarIcon, PencilIcon, PlusIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

const LIMITS: { key: LimitKey; label: string }[] = [
  { key: "users", label: "Usuarios" },
  { key: "branches", label: "Sucursales" },
  { key: "warehouses", label: "Bodegas" },
];

function EditPlanDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { update } = usePlans();
  const [form, setForm] = useState<PlanUpdateInput>({
    code: plan.code ?? "",
    name: plan.name,
    description: plan.description,
    is_public: plan.is_public,
    sort_order: plan.sort_order,
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Editar plan">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          update.mutate({ id: plan.id, data: form }, notify("Plan actualizado", onClose));
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Código">
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </Field>
          <Field label="Orden">
            <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </Field>
        </div>
        <Field label="Nombre">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Descripción">
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} />
          Plan público
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={!form.name?.trim() || update.isPending}>
            {update.isPending && <Spinner />}
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function AnchorDialog({ price, onClose }: { price: PlanPrice; onClose: () => void }) {
  const { updatePriceAnchor } = usePlans();
  const [day, setDay] = useState(String(price.billing_cycle_anchor_day ?? ""));
  const [mode, setMode] = useState<FirstChargeMode | "">(price.first_charge_mode ?? "");
  const n = Number(day);
  const valid = Number.isInteger(n) && n >= 1 && n <= 28;
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Día ancla de cobro"
      description="Día del mes en que se realizan los cobros de este precio."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            disabled={!valid || updatePriceAnchor.isPending}
            onClick={() => updatePriceAnchor.mutate({ id: price.id, day: n, mode: mode || null }, notify("Ancla actualizada", onClose))}
          >
            {updatePriceAnchor.isPending && <Spinner />}
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Día (1–28)">
          <Input type="number" min={1} max={28} value={day} onChange={(e) => setDay(e.target.value)} />
        </Field>
        <Field label="Primer cobro">
          <NativeSelect value={mode} onChange={(e) => setMode(e.target.value as FirstChargeMode | "")}>
            <option value="">Por defecto</option>
            {FIRST_CHARGE_MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </NativeSelect>
        </Field>
      </div>
    </Dialog>
  );
}

function PricesCard({ plan }: { plan: Plan }) {
  const { addPrice, syncPrice, archivePrice } = usePlans();
  const [adding, setAdding] = useState(false);
  const [anchorFor, setAnchorFor] = useState<PlanPrice | null>(null);
  const [archiving, setArchiving] = useState<PlanPrice | null>(null);
  const prices = [...(plan.prices ?? [])].sort((a, b) => Number(b.is_sellable) - Number(a.is_sellable));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Precios</CardTitle>
          <CardDescription>Cada precio se sincroniza como producto en Recurrente.</CardDescription>
        </div>
        <Button size="sm" onClick={() => setAdding(true)}>
          <PlusIcon /> Agregar precio
        </Button>
      </CardHeader>
      {prices.length === 0 ? (
        <CardContent className="text-sm text-muted-foreground">Este plan aún no tiene precios.</CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Monto</TableHead>
              <TableHead>Prueba</TableHead>
              <TableHead>Ancla</TableHead>
              <TableHead>Sincronización</TableHead>
              <TableHead>Venta</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {prices.map((p) => (
              <TableRow key={p.id} className={p.is_sellable ? "" : "opacity-60"}>
                <TableCell>
                  <span className="font-medium">{formatMoney(p.amount_in_cents, p.currency)}</span>{" "}
                  <span className="text-muted-foreground">{formatInterval(p.billing_interval, p.billing_interval_count)}</span>
                </TableCell>
                <TableCell>
                  {formatDuration(p.free_trial_interval, p.free_trial_interval_count)}
                </TableCell>
                <TableCell>
                  {p.billing_cycle_anchor_day ? `Día ${p.billing_cycle_anchor_day}` : "—"}
                  {p.first_charge_mode && (
                    <span className="ml-1 text-xs text-muted-foreground">
                      ({FIRST_CHARGE_MODES.find((m) => m.value === p.first_charge_mode)?.label})
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <StatusBadge kind="sync" value={p.sync_status} />
                    {p.sync_error && <span className="max-w-56 truncate text-xs text-red-600" title={p.sync_error}>{p.sync_error}</span>}
                  </div>
                </TableCell>
                <TableCell>
                  <ActiveBadge active={p.is_sellable} on="En venta" off="Archivado" />
                </TableCell>
                <TableCell>
                  {p.is_sellable && (
                    <div className="flex justify-end gap-1">
                      {p.sync_status !== "synced" && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Sincronizar"
                          disabled={syncPrice.isPending}
                          onClick={() => syncPrice.mutate(p.id, notify("Precio sincronizado"))}
                        >
                          <RefreshCwIcon />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-sm" title="Día ancla" onClick={() => setAnchorFor(p)}>
                        <CalendarIcon />
                      </Button>
                      <Button variant="ghost" size="icon-sm" title="Archivar" onClick={() => setArchiving(p)}>
                        <ArchiveIcon />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {adding && (
        <Dialog open onOpenChange={(o) => !o && setAdding(false)} title="Nuevo precio" className="max-w-xl">
          <PriceForm
            advanced
            pending={addPrice.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={(data) => addPrice.mutate({ id: plan.id, data }, notify("Precio agregado", () => setAdding(false)))}
          />
        </Dialog>
      )}
      {anchorFor && <AnchorDialog price={anchorFor} onClose={() => setAnchorFor(null)} />}
      {archiving && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setArchiving(null)}
          title="Archivar precio"
          description="El precio dejará de estar disponible para nuevas suscripciones. Las existentes no se modifican."
          confirmLabel="Archivar"
          destructive
          pending={archivePrice.isPending}
          onConfirm={() => archivePrice.mutate(archiving.id, notify("Precio archivado", () => setArchiving(null)))}
        />
      )}
    </Card>
  );
}

function LimitsCard({ plan }: { plan: Plan }) {
  const { setLimits } = usePlans();
  const initial = Object.fromEntries(
    LIMITS.map(({ key }) => {
      const l = plan.limits?.find((x) => x.limit_key === key);
      return [key, l ? (l.max_value === null ? null : String(l.max_value)) : ""];
    }),
  ) as Record<LimitKey, string | null>;
  const [values, setValues] = useState(initial);

  const save = () => {
    const limits: PlanLimitInput[] = LIMITS.filter(({ key }) => values[key] !== "").map(({ key }) => ({
      limit_key: key,
      max_value: values[key] === null ? null : Number(values[key]),
    }));
    setLimits.mutate({ id: plan.id, limits }, notify("Límites actualizados"));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Límites</CardTitle>
          <CardDescription>Vacío = sin definir. Ilimitado = sin tope.</CardDescription>
        </div>
        <Button size="sm" onClick={save} disabled={setLimits.isPending}>
          {setLimits.isPending && <Spinner />}
          Guardar
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {LIMITS.map(({ key, label }) => (
          <div key={key} className="flex items-center gap-3">
            <span className="w-24 text-sm">{label}</span>
            <Input
              type="number"
              min={0}
              className="w-28"
              disabled={values[key] === null}
              value={values[key] ?? ""}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Checkbox
                checked={values[key] === null}
                onChange={(e) => setValues({ ...values, [key]: e.target.checked ? null : "" })}
              />
              Ilimitado
            </label>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ChecklistCard({
  title,
  description,
  items,
  initial,
  loading,
  pending,
  onSave,
  warning,
}: {
  title: string;
  description?: string;
  items: { id: number; label: string; hint?: string }[];
  initial: number[];
  loading?: boolean;
  pending: boolean;
  onSave: (ids: number[]) => void;
  warning?: string;
}) {
  const [selected, setSelected] = useState(() => new Set(initial));
  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <Button size="sm" onClick={() => onSave([...selected])} disabled={pending || loading}>
          {pending && <Spinner />}
          Guardar
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {warning && <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">{warning}</p>}
        {loading ? (
          <LoadingRows rows={3} />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay elementos disponibles.</p>
        ) : (
          <div className="grid max-h-72 gap-1 overflow-y-auto sm:grid-cols-2">
            {items.map((it) => (
              <label key={it.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                <Checkbox className="mt-0.5" checked={selected.has(it.id)} onChange={() => toggle(it.id)} />
                <span className="flex flex-col">
                  {it.label}
                  {it.hint && <span className="text-xs text-muted-foreground">{it.hint}</span>}
                </span>
              </label>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PlanDetail({ plan }: { plan: Plan }) {
  const router = useRouter();
  const { remove, setBusinessTypes, setModules, setAddons } = usePlans();
  const businessTypes = useBusinessTypes().list;
  const catalog = useModuleCatalog();
  const addons = useAddons({ page_size: 100 }).list;
  const planModules = useQuery({ queryKey: qk.plans.part(plan.id, "modules"), queryFn: () => planService.modules(plan.id) });
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <>
      <PageHeader
        back={{ href: "/plans", label: "Planes" }}
        title={
          <span className="flex items-center gap-2">
            {plan.name}
            <Badge variant={plan.is_public ? "info" : "secondary"}>{plan.is_public ? "Público" : "Privado"}</Badge>
            <ActiveBadge active={plan.status} />
          </span>
        }
        description={plan.description}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <PencilIcon /> Editar
            </Button>
            <Button variant="destructive" onClick={() => setDeleting(true)}>
              <Trash2Icon /> Eliminar
            </Button>
          </>
        }
      />

      {plan.module_error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{plan.module_error}</div>
      )}

      <Card>
        <CardContent>
          <DescriptionList
            className="sm:grid-cols-4"
            items={[
              ["Código", <span key="c" className="font-mono">{plan.code ?? "—"}</span>],
              ["Orden", plan.sort_order],
              ["Creado", formatDate(plan.created_at)],
              ["Actualizado", formatDate(plan.update_at)],
            ]}
          />
        </CardContent>
      </Card>

      <PricesCard plan={plan} />

      <div className="grid gap-4 lg:grid-cols-2">
        <LimitsCard key={`limits-${plan.update_at}`} plan={plan} />
        {businessTypes.isPending ? (
          <Card><LoadingRows rows={3} /></Card>
        ) : (
          <ChecklistCard
            key={`bt-${plan.business_type_ids?.join(",")}`}
            title="Tipos de negocio"
            description="Tipos de negocio a los que se ofrece este plan."
            items={(businessTypes.data ?? []).map((b) => ({ id: b.id, label: b.name, hint: b.code }))}
            initial={plan.business_type_ids ?? []}
            pending={setBusinessTypes.isPending}
            onSave={(ids) => setBusinessTypes.mutate({ id: plan.id, businessTypeIds: ids }, notify("Tipos de negocio actualizados"))}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {catalog.isError || planModules.isError ? (
          <ErrorState error={catalog.error ?? planModules.error} />
        ) : (
          <ChecklistCard
            key={`mod-${planModules.data?.module_ids?.join(",") ?? "loading"}`}
            title="Módulos incluidos"
            items={(catalog.data ?? []).map((m) => ({ id: m.id, label: m.parent_id ? `↳ ${m.name}` : m.name, hint: m.path }))}
            initial={planModules.data?.module_ids ?? []}
            loading={catalog.isPending || planModules.isPending}
            pending={setModules.isPending}
            onSave={(ids) => setModules.mutate({ id: plan.id, moduleIds: ids }, notify("Módulos actualizados", () => planModules.refetch()))}
          />
        )}
        <ChecklistCard
          title="Add-ons disponibles"
          description="Add-ons que pueden contratarse con este plan."
          warning="Guardar reemplaza por completo la lista de add-ons asignados al plan."
          items={(addons.data?.data ?? []).map((a) => ({ id: a.id, label: a.name, hint: a.addon_kind === "module" ? "Módulo" : `Capacidad · ${a.limit_key}` }))}
          initial={[]}
          loading={addons.isPending}
          pending={setAddons.isPending}
          onSave={(ids) => setAddons.mutate({ id: plan.id, addonIds: ids }, notify("Add-ons actualizados"))}
        />
      </div>

      {editing && <EditPlanDialog plan={plan} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={setDeleting}
          title="Eliminar plan"
          description={`Se eliminará el plan "${plan.name}". Las suscripciones activas podrían impedir la eliminación.`}
          confirmLabel="Eliminar"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(plan.id, notify("Plan eliminado", () => router.push("/plans")))}
        />
      )}
    </>
  );
}

export default function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const plan = usePlan(Number(id));
  return (
    <QueryView query={plan} emptyMessage="Plan no encontrado" rows={8}>
      {(p) => <PlanDetail plan={p} />}
    </QueryView>
  );
}
