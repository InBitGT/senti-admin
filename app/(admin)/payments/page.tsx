"use client";

import { StatusChips, toOptionalNumber } from "@/components/common/filters";
import { PageHeader, Pagination, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatMoney } from "@/lib/format";
import { usePayments } from "@/src/hooks";
import type { PaymentStatus } from "@/src/types";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

type Filters = { tenant_id?: number; subscription_id?: number; from?: string; to?: string };

export default function PaymentsPage({ searchParams }: { searchParams: Promise<{ tenant_id?: string; subscription_id?: string }> }) {
  const initial = use(searchParams);
  const router = useRouter();
  const [tenantInput, setTenantInput] = useState(initial.tenant_id ?? "");
  const [subscriptionInput, setSubscriptionInput] = useState(initial.subscription_id ?? "");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [filters, setFilters] = useState<Filters>({
    tenant_id: toOptionalNumber(initial.tenant_id ?? ""),
    subscription_id: toOptionalNumber(initial.subscription_id ?? ""),
  });
  const [statuses, setStatuses] = useState<PaymentStatus[]>([]);
  const [page, setPage] = useState(1);

  const list = usePayments({ ...filters, payment_status: statuses, page, page_size: 20 });

  return (
    <>
      <PageHeader title="Pagos" description="Cobros recibidos por Recurrente para las suscripciones de los tenants." />

      <div className="flex flex-col gap-3">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilters({
              tenant_id: toOptionalNumber(tenantInput),
              subscription_id: toOptionalNumber(subscriptionInput),
              from: fromInput || undefined,
              to: toInput || undefined,
            });
          }}
        >
          <Input className="w-32" type="number" placeholder="Tenant ID" value={tenantInput} onChange={(e) => setTenantInput(e.target.value)} />
          <Input className="w-36" type="number" placeholder="Suscripción ID" value={subscriptionInput} onChange={(e) => setSubscriptionInput(e.target.value)} />
          <Input className="w-40" type="date" aria-label="Desde" value={fromInput} onChange={(e) => setFromInput(e.target.value)} />
          <Input className="w-40" type="date" aria-label="Hasta" value={toInput} onChange={(e) => setToInput(e.target.value)} />
          <Button type="submit" variant="secondary">Filtrar</Button>
        </form>
        <StatusChips
          kind="payment"
          label="Estado"
          value={statuses}
          onChange={(v) => {
            setPage(1);
            setStatuses(v);
          }}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se encontraron pagos">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Suscripción</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Reembolsado</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Recibo</TableHead>
                    <TableHead>Pagado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((p) => (
                    <TableRow key={p.id} data-clickable onClick={() => router.push(`/payments/${p.id}`)}>
                      <TableCell className="font-mono text-xs">#{p.id}</TableCell>
                      <TableCell>#{p.tenant_id}</TableCell>
                      <TableCell>#{p.subscription_id}</TableCell>
                      <TableCell className="font-medium tabular-nums">{formatMoney(p.amount_in_cents, p.currency)}</TableCell>
                      <TableCell className="tabular-nums">
                        {p.refunded_amount_in_cents > 0 ? formatMoney(p.refunded_amount_in_cents, p.currency) : "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="payment" value={p.payment_status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.receipt_number ?? "—"}</TableCell>
                      <TableCell>{formatDateTime(p.paid_at ?? p.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={res.page} totalPages={res.total_pages} total={res.total} onChange={setPage} />
            </>
          )}
        </QueryView>
      </Card>
    </>
  );
}
