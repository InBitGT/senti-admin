"use client";

import { PageHeader, Pagination, QueryView } from "@/components/common/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { useDisputes } from "@/src/hooks";
import Link from "next/link";
import { useState } from "react";

const CLOSED = ["won", "lost", "closed", "resolved"];

export default function DisputesPage() {
  const [page, setPage] = useState(1);
  const list = useDisputes(page, 20);

  return (
    <>
      <PageHeader title="Disputas" description="Contracargos abiertos por los tarjetahabientes en Recurrente." />
      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No hay disputas registradas">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID Recurrente</TableHead>
                    <TableHead>Pago</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Alertada</TableHead>
                    <TableHead>Creada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-mono text-xs">{d.recurrente_dispute_id}</TableCell>
                      <TableCell>
                        {d.payment_id ? (
                          <Link href={`/payments/${d.payment_id}`} className="underline-offset-2 hover:underline">#{d.payment_id}</Link>
                        ) : "—"}
                      </TableCell>
                      <TableCell>{d.tenant_id ? `#${d.tenant_id}` : "—"}</TableCell>
                      <TableCell>
                        <Badge variant={CLOSED.includes(d.dispute_status) ? "secondary" : "danger"}>{d.dispute_status}</Badge>
                      </TableCell>
                      <TableCell className="max-w-64 truncate" title={d.reason}>{d.reason || "—"}</TableCell>
                      <TableCell>{formatDateTime(d.alerted_at)}</TableCell>
                      <TableCell>{formatDateTime(d.created_at)}</TableCell>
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
