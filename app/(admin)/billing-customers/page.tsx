"use client";

import { toOptionalNumber } from "@/components/common/filters";
import { PageHeader, Pagination, QueryView } from "@/components/common/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/format";
import { useBillingCustomers } from "@/src/hooks";
import type { BillingCardFilter } from "@/src/types";
import Link from "next/link";
import { use, useState } from "react";

type Filters = { search?: string; owner_user_id?: number; tenant_id?: number };

export default function BillingCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ owner_user_id?: string; tenant_id?: string; search?: string }>;
}) {
  const initial = use(searchParams);
  const [searchInput, setSearchInput] = useState(initial.search ?? "");
  const [ownerInput, setOwnerInput] = useState(initial.owner_user_id ?? "");
  const [tenantInput, setTenantInput] = useState(initial.tenant_id ?? "");
  const [filters, setFilters] = useState<Filters>({
    search: initial.search || undefined,
    owner_user_id: toOptionalNumber(initial.owner_user_id ?? ""),
    tenant_id: toOptionalNumber(initial.tenant_id ?? ""),
  });
  const [card, setCard] = useState<BillingCardFilter>("");
  const [page, setPage] = useState(1);

  const list = useBillingCustomers({ ...filters, card: card || undefined, page, page_size: 20 });

  return (
    <>
      <PageHeader
        title="Datos de facturación"
        description="Clientes de facturación de los dueños de cada empresa: nombre, correo, NIT y tarjeta registrada en Recurrente."
      />

      <div className="flex flex-col gap-3">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilters({
              search: searchInput.trim() || undefined,
              owner_user_id: toOptionalNumber(ownerInput),
              tenant_id: toOptionalNumber(tenantInput),
            });
          }}
        >
          <Input
            className="w-64"
            placeholder="Correo, nombre, NIT o cus_…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Input className="w-32" type="number" placeholder="Usuario ID" value={ownerInput} onChange={(e) => setOwnerInput(e.target.value)} />
          <Input className="w-32" type="number" placeholder="Tenant ID" value={tenantInput} onChange={(e) => setTenantInput(e.target.value)} />
          <Button type="submit" variant="secondary">Filtrar</Button>
        </form>
        <Tabs
          value={card}
          onChange={(v) => {
            setPage(1);
            setCard(v);
          }}
          items={[
            { value: "", label: "Todos" },
            { value: "with", label: "Con tarjeta" },
            { value: "without", label: "Sin tarjeta" },
          ]}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se encontraron datos de facturación">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Correo</TableHead>
                    <TableHead>NIT</TableHead>
                    <TableHead>Tarjeta</TableHead>
                    <TableHead>Recurrente</TableHead>
                    <TableHead>Tenants</TableHead>
                    <TableHead>Actualizado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">#{c.id}</TableCell>
                      <TableCell>#{c.owner_user_id}</TableCell>
                      <TableCell className="font-medium">{c.full_name || "—"}</TableCell>
                      <TableCell>{c.email || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{c.nit || "CF"}</TableCell>
                      <TableCell>
                        {c.card_last4 ? (
                          <span className="tabular-nums">
                            {(c.card_brand ?? "Tarjeta").toUpperCase()} •••• {c.card_last4}
                          </span>
                        ) : (
                          <Badge variant="warning">Sin tarjeta</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {c.recurrente_customer_id ? (
                          <span className="font-mono text-xs">{c.recurrente_customer_id}</span>
                        ) : (
                          <Badge variant="outline">Sin registrar</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {c.tenant_ids.length ? (
                          <div className="flex flex-wrap gap-1">
                            {c.tenant_ids.map((id) => (
                              <Link key={id} href={`/tenants/${id}`} className="text-primary hover:underline">
                                #{id}
                              </Link>
                            ))}
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>{formatDateTime(c.updated_at)}</TableCell>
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
