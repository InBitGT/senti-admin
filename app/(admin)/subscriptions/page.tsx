"use client";

import { StatusChips, toOptionalNumber } from "@/components/common/filters";
import { PageHeader, Pagination, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatInterval, formatMoney } from "@/lib/format";
import { useSubscriptions, useTenantNames } from "@/src/hooks";
import type { SubscriptionStatus } from "@/src/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

export default function SubscriptionsPage({ searchParams }: { searchParams: Promise<{ tenant_id?: string; plan_id?: string }> }) {
  const initial = use(searchParams);
  const router = useRouter();
  const [tenantInput, setTenantInput] = useState(initial.tenant_id ?? "");
  const [planInput, setPlanInput] = useState(initial.plan_id ?? "");
  const [filters, setFilters] = useState<{ tenant_id?: number; plan_id?: number }>({
    tenant_id: toOptionalNumber(initial.tenant_id ?? ""),
    plan_id: toOptionalNumber(initial.plan_id ?? ""),
  });
  const [statuses, setStatuses] = useState<SubscriptionStatus[]>([]);
  const [page, setPage] = useState(1);

  const list = useSubscriptions({ ...filters, subscription_status: statuses, page, page_size: 20 });
  const tenantNames = useTenantNames();

  return (
    <>
      <PageHeader title="Suscripciones" description="Suscripciones de los tenants y su estado de cobro." />

      <div className="flex flex-col gap-3">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilters({ tenant_id: toOptionalNumber(tenantInput), plan_id: toOptionalNumber(planInput) });
          }}
        >
          <Input className="w-36" type="number" placeholder="Tenant ID" value={tenantInput} onChange={(e) => setTenantInput(e.target.value)} />
          <Input className="w-36" type="number" placeholder="Plan ID" value={planInput} onChange={(e) => setPlanInput(e.target.value)} />
          <Button type="submit" variant="secondary">Filtrar</Button>
        </form>
        <StatusChips
          kind="subscription"
          label="Estado"
          value={statuses}
          onChange={(v) => {
            setPage(1);
            setStatuses(v);
          }}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se encontraron suscripciones">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Renovación</TableHead>
                    <TableHead>Creada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((s) => (
                    <TableRow key={s.id} data-clickable onClick={() => router.push(`/subscriptions/${s.id}`)}>
                      <TableCell className="font-mono text-xs">#{s.id}</TableCell>
                      <TableCell>
                        <Link
                          href={`/tenants/${s.tenant_id}`}
                          className="font-medium hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {tenantNames.get(s.tenant_id) ?? "—"}
                        </Link>
                        <div className="font-mono text-xs text-muted-foreground">#{s.tenant_id}</div>
                      </TableCell>
                      <TableCell className="font-medium">{s.plan?.name ?? `Plan #${s.plan_id}`}</TableCell>
                      <TableCell>
                        {s.plan_price
                          ? `${formatMoney(s.plan_price.amount_in_cents, s.plan_price.currency)} ${formatInterval(s.plan_price.billing_interval, s.plan_price.billing_interval_count)}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <StatusBadge kind="subscription" value={s.subscription_status} />
                          {s.cancel_at_period_end && <Badge variant="warning">cancela al final</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(s.renew_at)}</TableCell>
                      <TableCell>{formatDate(s.created_at)}</TableCell>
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
