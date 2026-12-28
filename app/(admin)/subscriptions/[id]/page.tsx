"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { toast } from "@/components/common/toaster";
import { DescriptionList, EmptyState, Field, LoadingRows, PageHeader, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorMessage, formatDate, formatDateTime, formatInterval, formatMoney } from "@/lib/format";
import { useAddons, usePayments, usePlans, useSubscription } from "@/src/hooks";
import type { ChangePlanPreview, SubscriptionAddon, SubscriptionDetail } from "@/src/types";
import {
  ArrowRightLeftIcon,
  BanIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

type Sub = ReturnType<typeof useSubscription>;

type SyncChange = { field: string; from: string; to: string };
type SyncEntry = { at: Date; ms: number; ok: boolean; error?: string; changes: SyncChange[]; trace: string[] };

const card = (d: SubscriptionDetail) =>
  d.gateway?.card_last4 ? `${d.gateway.card_brand ?? ""} •••• ${d.gateway.card_last4}`.trim() : "—";

const SYNC_FIELDS: [string, (d: SubscriptionDetail) => string][] = [
  ["Estado", (d) => d.subscription_status],
  ["Estado en Recurrente", (d) => d.gateway?.gateway_status ?? "—"],
  ["Plan", (d) => d.plan?.name ?? `#${d.plan_id}`],
  ["Precio", (d) => (d.plan_price_id ? `#${d.plan_price_id}` : "—")],
  ["Renovación", (d) => formatDate(d.renew_at)],
  ["Fin", (d) => formatDate(d.end_at)],
  ["Próximo intento de cobro", (d) => formatDateTime(d.gateway?.next_payment_attempt_at ?? d.next_payment_attempt_at)],
  ["Vencida desde", (d) => formatDate(d.past_due_since)],
  ["Cancela al final del periodo", (d) => (d.cancel_at_period_end ? "sí" : "no")],
  ["Tarjeta", card],
];

const diffSync = (before: SubscriptionDetail, after: SubscriptionDetail): SyncChange[] =>
  SYNC_FIELDS.map(([field, get]) => ({ field, from: get(before), to: get(after) })).filter((c) => c.from !== c.to);

function SyncLog({ entries }: { entries: SyncEntry[] }) {
  return (
    <Card>
      <CardHeader><CardTitle>Registro de sincronización con Recurrente</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {entries.map((e) => (
          <div key={e.at.getTime()} className="flex flex-col gap-1 border-l-2 pl-3" style={{ borderColor: e.ok ? "#22c55e" : "#ef4444" }}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={e.ok ? "success" : "danger"}>{e.ok ? "OK" : "Error"}</Badge>
              <span className="tabular-nums">{formatDateTime(e.at.toISOString())}</span>
              <span className="text-muted-foreground tabular-nums">{e.ms} ms</span>
            </div>
            {!e.ok ? (
              <p className="text-red-600">{e.error}</p>
            ) : e.changes.length === 0 ? (
              <p className="text-muted-foreground">Sin cambios en los datos de la suscripción.</p>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {e.changes.map((c) => (
                  <li key={c.field}>
                    <span className="font-medium">{c.field}:</span>{" "}
                    <span className="text-muted-foreground line-through">{c.from}</span> → <span>{c.to}</span>
                  </li>
                ))}
              </ul>
            )}
            {e.trace.length > 0 ? (
              <details open={!e.ok || e.changes.length === 0}>
                <summary className="cursor-pointer text-muted-foreground">Pasos del servidor ({e.trace.length})</summary>
                <pre className="mt-1 max-h-80 overflow-auto rounded-md bg-muted p-2 text-xs leading-relaxed whitespace-pre-wrap">
                  {e.trace.join("\n")}
                </pre>
              </details>
            ) : (
              <p className="text-xs text-amber-600">
                El servidor no devolvió pasos: transaction-service o payment-service no tienen la versión nueva desplegada.
              </p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

const LIMIT_LABEL: Record<string, string> = { users: "Usuarios", branches: "Sucursales", warehouses: "Bodegas" };
const SOURCE_LABEL: Record<string, string> = { backoffice: "Backoffice", client: "Cliente", webhook: "Webhook" };

function ChangePlanDialog({ sub, subscription, onClose }: { sub: Sub; subscription: SubscriptionDetail; onClose: () => void }) {
  const plans = usePlans({ page_size: 100 }).list;
  const [planId, setPlanId] = useState<number | "">(subscription.plan_id);
  const [priceId, setPriceId] = useState<number | "">("");
  const [preview, setPreview] = useState<ChangePlanPreview | null>(null);

  const plan = plans.data?.data.find((p) => p.id === planId);
  const prices = (plan?.prices ?? []).filter((p) => p.is_sellable && p.id !== subscription.plan_price_id);

  const runPreview = () => {
    if (!priceId) return;
    sub.changePlanPreview.mutate(priceId, { ...notify("Previsualización lista"), onSuccess: setPreview });
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Cambiar plan"
      description="Previsualiza el impacto antes de aplicar el cambio."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          {preview ? (
            <Button
              disabled={sub.changePlan.isPending}
              onClick={() => sub.changePlan.mutate(preview.to_plan_price_id, notify("Plan cambiado", onClose))}
            >
              {sub.changePlan.isPending && <Spinner />}
              Confirmar cambio
            </Button>
          ) : (
            <Button disabled={!priceId || sub.changePlanPreview.isPending} onClick={runPreview}>
              {sub.changePlanPreview.isPending && <Spinner />}
              Previsualizar
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan">
            <NativeSelect
              disabled={plans.isPending}
              value={planId}
              onChange={(e) => {
                setPlanId(e.target.value ? Number(e.target.value) : "");
                setPriceId("");
                setPreview(null);
              }}
            >
              <option value="">Selecciona</option>
              {plans.data?.data.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Precio">
            <NativeSelect
              disabled={!plan}
              value={priceId}
              onChange={(e) => {
                setPriceId(e.target.value ? Number(e.target.value) : "");
                setPreview(null);
              }}
            >
              <option value="">{prices.length ? "Selecciona" : "Sin precios disponibles"}</option>
              {prices.map((p) => (
                <option key={p.id} value={p.id}>
                  {formatMoney(p.amount_in_cents, p.currency)} {formatInterval(p.billing_interval, p.billing_interval_count)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        {preview && (
          <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={preview.direction === "upgrade" ? "success" : "warning"}>
                {preview.direction === "upgrade" ? "Upgrade" : "Downgrade"}
              </Badge>
              <span className="text-muted-foreground">
                {preview.mode === "now_and_charge" ? "Se aplica ahora y se cobra la diferencia" : "Se aplica en el próximo ciclo"}
              </span>
            </div>
            <DescriptionList
              items={[
                ["A cobrar ahora", <strong key="a">{formatMoney(preview.amount_due_now_in_cents, preview.currency)}</strong>],
                ["Próximo cobro", formatDate(preview.next_payment_at)],
              ]}
            />
            {preview.addons_to_remove.length > 0 && (
              <div className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                <p className="mb-1 font-medium">Se removerán estos add-ons:</p>
                <ul className="list-disc pl-4">
                  {preview.addons_to_remove.map((a) => (
                    <li key={a.addon_id}>{a.name} — {a.reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}

function PauseDialog({ sub, onClose }: { sub: Sub; onClose: () => void }) {
  const [date, setDate] = useState("");
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Pausar suscripción"
      description="Los cobros se detienen mientras la suscripción esté pausada."
      confirmLabel="Pausar"
      pending={sub.pause.isPending}
      onConfirm={() => sub.pause.mutate(date || undefined, notify("Suscripción pausada", onClose))}
    >
      <Field label="Reanudar automáticamente el" hint="Opcional. Si lo dejas vacío, se reanuda manualmente.">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}

function CancelDialog({ sub, onClose }: { sub: Sub; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [immediate, setImmediate] = useState(false);
  const [force, setForce] = useState(false);
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Cancelar suscripción"
      description={immediate ? "Se cancelará de inmediato." : "Se cancelará al final del periodo actual."}
      confirmLabel="Cancelar suscripción"
      destructive
      pending={sub.cancel.isPending}
      onConfirm={() =>
        sub.cancel.mutate({ reason: reason.trim() || undefined, immediate, force }, notify("Suscripción cancelada", onClose))
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Motivo">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Solicitud del cliente…" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={immediate} onChange={(e) => setImmediate(e.target.checked)} />
          Cancelar inmediatamente
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={force} onChange={(e) => setForce(e.target.checked)} />
          Forzar (ignorar periodos mínimos de permanencia)
        </label>
      </div>
    </ConfirmDialog>
  );
}

function AddAddonDialog({ sub, onClose }: { sub: Sub; onClose: () => void }) {
  const addons = useAddons({ page_size: 100 }).list;
  const [priceId, setPriceId] = useState<number | "">("");
  const [qty, setQty] = useState(1);
  const options = (addons.data?.data ?? []).flatMap((a) =>
    (a.prices ?? []).filter((p) => p.is_sellable).map((p) => ({ id: p.id, label: `${a.name} · ${formatMoney(p.amount_in_cents, p.currency)} ${formatInterval(p.billing_interval, p.billing_interval_count)}` })),
  );
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Agregar add-on"
      confirmLabel="Agregar"
      disabled={!priceId || qty < 1}
      pending={sub.addAddon.isPending}
      onConfirm={() => priceId && sub.addAddon.mutate({ addonPriceId: priceId, quantity: qty }, notify("Add-on agregado", onClose))}
    >
      <div className="grid grid-cols-3 gap-3">
        <Field label="Add-on" className="col-span-2">
          <NativeSelect disabled={addons.isPending} value={priceId} onChange={(e) => setPriceId(e.target.value ? Number(e.target.value) : "")}>
            <option value="">Selecciona</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Cantidad">
          <Input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
        </Field>
      </div>
    </ConfirmDialog>
  );
}

function AddonRow({ sub, item }: { sub: Sub; item: SubscriptionAddon }) {
  const editable = item.addon_status === "active";
  const busy = sub.addonQuantity.isPending || sub.removeAddon.isPending;
  const setQty = (quantity: number) => sub.addonQuantity.mutate({ addonId: item.addon_id, quantity }, notify("Cantidad actualizada"));
  return (
    <TableRow>
      <TableCell className="font-medium">{item.addon?.name ?? `Add-on #${item.addon_id}`}</TableCell>
      <TableCell>
        {item.addon_price
          ? `${formatMoney(item.addon_price.amount_in_cents, item.addon_price.currency)} ${formatInterval(item.addon_price.billing_interval, item.addon_price.billing_interval_count)}`
          : "—"}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          {editable && item.addon?.addon_kind === "capacity" && (
            <Button variant="outline" size="icon-xs" disabled={busy || item.quantity <= 1} onClick={() => setQty(item.quantity - 1)} aria-label="Reducir">
              <MinusIcon />
            </Button>
          )}
          <span className="w-6 text-center tabular-nums">{item.quantity}</span>
          {editable && item.addon?.addon_kind === "capacity" && (
            <Button variant="outline" size="icon-xs" disabled={busy} onClick={() => setQty(item.quantity + 1)} aria-label="Aumentar">
              <PlusIcon />
            </Button>
          )}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-0.5">
          <StatusBadge kind="addon" value={item.addon_status} />
          {item.last_error && <span className="max-w-48 truncate text-xs text-red-600" title={item.last_error}>{item.last_error}</span>}
        </div>
      </TableCell>
      <TableCell>{formatDate(item.started_at)}</TableCell>
      <TableCell className="text-right">
        {editable && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Remover"
            disabled={busy}
            onClick={() => sub.removeAddon.mutate(item.addon_id, notify("Add-on en proceso de remoción"))}
          >
            <Trash2Icon className="text-red-600" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}

function SubscriptionView({ id, s, sub }: { id: number; s: SubscriptionDetail; sub: Sub }) {
  const router = useRouter();
  const payments = usePayments({ subscription_id: id, page_size: 10 });
  const [dialog, setDialog] = useState<null | "plan" | "pause" | "cancel" | "addon">(null);
  const [syncLog, setSyncLog] = useState<SyncEntry[]>([]);
  const close = () => setDialog(null);

  const runSync = () => {
    const before = s;
    const at = new Date();
    const started = performance.now();
    const record = (entry: Omit<SyncEntry, "at" | "ms">) => {
      if (entry.trace.length) console.info(`[sync] suscripción #${id} pasos:\n${entry.trace.join("\n")}`);
      const full = { ...entry, at, ms: Math.round(performance.now() - started) };
      console.info(`[sync] suscripción #${id}`, full);
      setSyncLog((prev) => [full, ...prev].slice(0, 20));
    };
    console.info(`[sync] suscripción #${id}: sincronizando con Recurrente`);
    sub.sync.mutate(undefined, {
      onSuccess: (after) => {
        const trace = after?.sync_trace ?? [];
        const changes = after ? diffSync(before, after) : [];
        if (after?.sync_error) {
          toast.error(after.sync_error);
          record({ ok: false, error: after.sync_error, changes, trace });
          return;
        }
        toast.success("Sincronizada con Recurrente");
        record({ ok: true, changes, trace });
      },
      onError: (error: unknown) => {
        toast.error(errorMessage(error));
        record({ ok: false, error: errorMessage(error), changes: [], trace: [] });
      },
    });
  };
  const terminal = s.subscription_status === "canceled" || s.subscription_status === "expired";

  return (
    <>
      <PageHeader
        back={{ href: "/subscriptions", label: "Suscripciones" }}
        title={
          <span className="flex flex-wrap items-center gap-2">
            Suscripción #{s.id}
            <StatusBadge kind="subscription" value={s.subscription_status} />
            {s.cancel_at_period_end && <Badge variant="warning">cancela al final del periodo</Badge>}
          </span>
        }
        description={`Tenant #${s.tenant_id} · ${s.plan?.name ?? `Plan #${s.plan_id}`}`}
        actions={
          <>
            <Button variant="outline" disabled={sub.sync.isPending} onClick={runSync}>
              {sub.sync.isPending ? <Spinner /> : <RefreshCwIcon />}
              Sincronizar
            </Button>
            {!terminal && (
              <>
                <Button variant="outline" onClick={() => setDialog("plan")}>
                  <ArrowRightLeftIcon /> Cambiar plan
                </Button>
                {s.subscription_status === "paused" ? (
                  <Button variant="outline" disabled={sub.resume.isPending} onClick={() => sub.resume.mutate(undefined, notify("Suscripción reanudada"))}>
                    {sub.resume.isPending ? <Spinner /> : <PlayIcon />}
                    Reanudar
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setDialog("pause")}>
                    <PauseIcon /> Pausar
                  </Button>
                )}
                <Button variant="destructive" onClick={() => setDialog("cancel")}>
                  <BanIcon /> Cancelar
                </Button>
              </>
            )}
          </>
        }
      />

      {syncLog.length > 0 && <SyncLog entries={syncLog} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Detalle</CardTitle></CardHeader>
          <CardContent>
            <DescriptionList
              className="sm:grid-cols-3"
              items={[
                ["Plan", s.plan?.name ?? `#${s.plan_id}`],
                ["Precio", s.plan_price ? `${formatMoney(s.plan_price.amount_in_cents, s.plan_price.currency)} ${formatInterval(s.plan_price.billing_interval, s.plan_price.billing_interval_count)}` : "—"],
                ["Cambio programado", s.scheduled_plan_price_id ? `Precio #${s.scheduled_plan_price_id}` : "—"],
                ["Inicio", formatDate(s.astarted_at)],
                ["Renovación", formatDate(s.renew_at)],
                ["Fin", formatDate(s.end_at)],
                ["Próximo intento de cobro", formatDateTime(s.next_payment_attempt_at)],
                ["Fin de prueba", formatDate(s.trial_ends_at)],
                ["Vencida desde", formatDate(s.past_due_since)],
                ["Motivo de cancelación", s.cancel_reason || "—"],
                ["Eliminación de datos", formatDate(s.data_deletion_at)],
                ["Creada", formatDateTime(s.created_at)],
              ]}
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>Pasarela</CardTitle></CardHeader>
            <CardContent>
              {s.gateway ? (
                <DescriptionList
                  className="sm:grid-cols-1"
                  items={[
                    ["Estado en Recurrente", <Badge key="g" variant="outline">{s.gateway.gateway_status}</Badge>],
                    ["Tarjeta", s.gateway.card_last4 ? `${s.gateway.card_brand ?? ""} •••• ${s.gateway.card_last4}` : "—"],
                    ["Próximo intento", formatDateTime(s.gateway.next_payment_attempt_at)],
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Sin información de la pasarela.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Uso</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              {sub.usage.isPending ? (
                <LoadingRows rows={3} />
              ) : !sub.usage.data?.length ? (
                <p className="text-sm text-muted-foreground">Sin datos de uso.</p>
              ) : (
                sub.usage.data.map((u) => {
                  const pct = u.unlimited || !u.max_value ? 0 : Math.min(100, (u.used / u.max_value) * 100);
                  return (
                    <div key={u.limit_key} className="flex flex-col gap-1 text-sm">
                      <div className="flex justify-between">
                        <span>{LIMIT_LABEL[u.limit_key] ?? u.limit_key}</span>
                        <span className="tabular-nums text-muted-foreground">
                          {u.used} / {u.unlimited ? "∞" : u.max_value}
                          {u.extra > 0 && ` (+${u.extra})`}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={pct >= 100 ? "h-full bg-red-500" : pct >= 80 ? "h-full bg-amber-500" : "h-full bg-primary"}
                          style={{ width: `${u.unlimited ? 0 : pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="pb-0">
        <CardHeader>
          <CardTitle>Add-ons</CardTitle>
          {!terminal && (
            <Button size="sm" onClick={() => setDialog("addon")}>
              <PlusIcon /> Agregar add-on
            </Button>
          )}
        </CardHeader>
        <QueryView query={sub.addons} isEmpty={(d) => d.length === 0} emptyMessage="Sin add-ons" rows={2}>
          {(items) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Add-on</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Cantidad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((a) => (
                  <AddonRow key={a.id} sub={sub} item={a} />
                ))}
              </TableBody>
            </Table>
          )}
        </QueryView>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="pb-0">
          <CardHeader><CardTitle>Pagos recientes</CardTitle></CardHeader>
          <QueryView query={payments} isEmpty={(d) => !d.data?.length} emptyMessage="Sin pagos" rows={3}>
            {(res) => (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((p) => (
                    <TableRow key={p.id} data-clickable onClick={() => router.push(`/payments/${p.id}`)}>
                      <TableCell>{formatDateTime(p.paid_at ?? p.created_at)}</TableCell>
                      <TableCell>{formatMoney(p.amount_in_cents, p.currency)}</TableCell>
                      <TableCell><StatusBadge kind="payment" value={p.payment_status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryView>
        </Card>

        <Card className="pb-0">
          <CardHeader><CardTitle>Historial</CardTitle></CardHeader>
          <QueryView query={sub.history} isEmpty={(d) => d.length === 0} emptyMessage="Sin cambios registrados" rows={3}>
            {(items) => (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cambio</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead>Nota</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell>{formatDateTime(h.created_at)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-xs">
                          {(h.from_status || h.to_status) && h.from_status !== h.to_status && (
                            <span className="flex items-center gap-1">
                              <StatusBadge kind="subscription" value={h.from_status} />→
                              <StatusBadge kind="subscription" value={h.to_status} />
                            </span>
                          )}
                          {h.from_plan_price_id !== h.to_plan_price_id && (
                            <span className="text-muted-foreground">
                              Precio #{h.from_plan_price_id ?? "—"} → #{h.to_plan_price_id ?? "—"}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {SOURCE_LABEL[h.source] ?? h.source}
                        {h.user_id && <span className="text-xs text-muted-foreground"> · usuario #{h.user_id}</span>}
                      </TableCell>
                      <TableCell className="max-w-56 truncate" title={h.note ?? undefined}>{h.note || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryView>
        </Card>
      </div>

      {dialog === "plan" && <ChangePlanDialog sub={sub} subscription={s} onClose={close} />}
      {dialog === "pause" && <PauseDialog sub={sub} onClose={close} />}
      {dialog === "cancel" && <CancelDialog sub={sub} onClose={close} />}
      {dialog === "addon" && <AddAddonDialog sub={sub} onClose={close} />}
    </>
  );
}

export default function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const sub = useSubscription(id);
  if (!Number.isFinite(id)) return <EmptyState message="Suscripción no encontrada" />;
  return (
    <QueryView query={sub.detail} emptyMessage="Suscripción no encontrada" rows={8}>
      {(s) => <SubscriptionView id={id} s={s} sub={sub} />}
    </QueryView>
  );
}
