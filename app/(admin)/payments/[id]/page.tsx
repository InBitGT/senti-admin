"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { DescriptionList, Field, PageHeader, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatMoney } from "@/lib/format";
import { usePayment } from "@/src/hooks";
import type { Payment } from "@/src/types";
import { ExternalLinkIcon, Undo2Icon } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";

function RefundDialog({ payment, refund, onClose }: { payment: Payment; refund: ReturnType<typeof usePayment>["refund"]; onClose: () => void }) {
  const available = payment.amount_in_cents - payment.refunded_amount_in_cents;
  const [amount, setAmount] = useState((available / 100).toFixed(2));
  const [reason, setReason] = useState("");
  const cents = Math.round(Number(amount) * 100);
  const valid = reason.trim() && cents > 0 && cents <= available;

  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Reembolsar pago"
      description={`Disponible para reembolsar: ${formatMoney(available, payment.currency)}`}
      confirmLabel="Reembolsar"
      destructive
      disabled={!valid}
      pending={refund.isPending}
      onConfirm={() =>
        refund.mutate(
          { amount_in_cents: cents === available ? undefined : cents, reason: reason.trim() },
          notify("Reembolso solicitado", onClose),
        )
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={`Monto (${payment.currency})`} hint="Déjalo en el total para un reembolso completo.">
          <Input type="number" min={0.01} step="0.01" max={available / 100} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Motivo">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Cobro duplicado, solicitud del cliente…" />
        </Field>
      </div>
    </ConfirmDialog>
  );
}

export default function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { detail, refunds, refund } = usePayment(id);
  const [refunding, setRefunding] = useState(false);

  return (
    <QueryView query={detail} emptyMessage="Pago no encontrado" rows={6}>
      {(p) => {
        const refundable = p.payment_status === "succeeded" && p.refunded_amount_in_cents < p.amount_in_cents;
        return (
          <>
            <PageHeader
              back={{ href: "/payments", label: "Pagos" }}
              title={
                <span className="flex items-center gap-2">
                  Pago #{p.id} · {formatMoney(p.amount_in_cents, p.currency)}
                  <StatusBadge kind="payment" value={p.payment_status} />
                </span>
              }
              actions={
                <>
                  {p.tax_invoice_url && (
                    <a href={p.tax_invoice_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
                      <ExternalLinkIcon /> Factura
                    </a>
                  )}
                  {refundable && (
                    <Button variant="destructive" onClick={() => setRefunding(true)}>
                      <Undo2Icon /> Reembolsar
                    </Button>
                  )}
                </>
              }
            />

            {p.failure_reason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{p.failure_reason}</div>
            )}

            <Card>
              <CardContent>
                <DescriptionList
                  className="sm:grid-cols-3"
                  items={[
                    ["Tenant", `#${p.tenant_id}`],
                    ["Suscripción", <Link key="s" href={`/subscriptions/${p.subscription_id}`} className="underline-offset-2 hover:underline">#{p.subscription_id}</Link>],
                    ["Recibo", p.receipt_number ?? "—"],
                    ["Pagado", formatDateTime(p.paid_at)],
                    ["Creado", formatDateTime(p.created_at)],
                    ["Reembolsado", formatMoney(p.refunded_amount_in_cents, p.currency)],
                    ["Intent Recurrente", <span key="i" className="font-mono text-xs">{p.recurrente_intent_id}</span>],
                    ["Pago Recurrente", <span key="p" className="font-mono text-xs">{p.recurrente_payment_id ?? "—"}</span>],
                  ]}
                />
              </CardContent>
            </Card>

            <Card className="pb-0">
              <CardHeader><CardTitle>Reembolsos</CardTitle></CardHeader>
              <QueryView query={refunds} isEmpty={(d) => d.length === 0} emptyMessage="Sin reembolsos" rows={2}>
                {(items) => (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Motivo</TableHead>
                        <TableHead>Usuario</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell>{formatDateTime(r.created_at)}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatMoney(r.amount_in_cents, p.currency)}</TableCell>
                          <TableCell>
                            <StatusBadge kind="refund" value={r.refund_status} />
                            {r.failure_reason && <p className="text-xs text-red-600">{r.failure_reason}</p>}
                          </TableCell>
                          <TableCell className="max-w-64 truncate" title={r.reason ?? undefined}>{r.reason ?? "—"}</TableCell>
                          <TableCell>{r.user_id ? `#${r.user_id}` : "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </QueryView>
            </Card>

            {refunding && <RefundDialog payment={p} refund={refund} onClose={() => setRefunding(false)} />}
          </>
        );
      }}
    </QueryView>
  );
}
