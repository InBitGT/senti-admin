"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { toOptionalNumber } from "@/components/common/filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { useTenantDeletion } from "@/src/hooks";
import type { DeletionReport } from "@/src/types";
import { CheckCircle2Icon, FlaskConicalIcon, Trash2Icon, XCircleIcon } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";

function ReportView({ report }: { report: DeletionReport }) {
  const totalRows = report.services.reduce((sum, s) => sum + (s.tables ?? []).reduce((n, t) => n + t.rows, 0), 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant={report.dry_run ? "info" : "danger"}>{report.dry_run ? "Simulación" : "Borrado real"}</Badge>
        <Badge variant={report.success ? "success" : "danger"}>
          {report.success ? "Todos los servicios respondieron" : "Algún servicio falló"}
        </Badge>
        <span className="text-muted-foreground">
          Tenant #{report.tenant_id} · {totalRows} fila(s) {report.dry_run ? "se borrarían" : "borradas"}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {report.services.map((s) => (
          <div key={s.service} className="rounded-lg border p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              {s.success ? <CheckCircle2Icon className="size-4 text-emerald-600" /> : <XCircleIcon className="size-4 text-red-600" />}
              {s.service}
            </div>
            {s.error_message && <p className="mb-2 text-xs text-red-700">{s.error_message}</p>}
            {s.tables?.length ? (
              <ul className="flex flex-col gap-0.5 text-xs">
                {s.tables.map((t) => (
                  <li key={t.table} className="flex justify-between gap-2">
                    <span className="truncate font-mono text-muted-foreground">{t.table}</span>
                    <span className="tabular-nums">{t.rows}</span>
                  </li>
                ))}
              </ul>
            ) : (
              !s.error_message && <p className="text-xs text-muted-foreground">Sin datos</p>
            )}
          </div>
        ))}
      </div>
      {report.skipped?.length ? (
        <p className="text-xs text-amber-700">Servicios omitidos: {report.skipped.join(", ")}</p>
      ) : null}
    </div>
  );
}

function ExecuteDialog({
  tenantId,
  reason,
  onClose,
  onDone,
}: {
  tenantId: number;
  reason: string;
  onClose: () => void;
  onDone: (report: DeletionReport) => void;
}) {
  const { execute } = useTenantDeletion();
  const [confirm, setConfirm] = useState("");
  const expected = `BORRAR ${tenantId}`;

  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Borrar los datos del tenant #${tenantId}`}
      description="Esto borra de verdad los datos del tenant en todos los servicios. No se puede deshacer."
      confirmLabel="Borrar datos"
      destructive
      disabled={confirm !== expected}
      pending={execute.isPending}
      onConfirm={() =>
        execute.mutate(
          { tenantId, reason },
          notify<DeletionReport>("Borrado ejecutado", (report) => {
            onDone(report);
            onClose();
          }),
        )
      }
    >
      <Field label={<>Escribe <span className="font-mono">{expected}</span> para confirmar</>}>
        <Input autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={expected} />
      </Field>
    </ConfirmDialog>
  );
}

export default function DeletionsPage({ searchParams }: { searchParams: Promise<{ tenant_id?: string }> }) {
  const initial = use(searchParams);
  const { scheduled, simulate } = useTenantDeletion();
  const [tenantInput, setTenantInput] = useState(initial.tenant_id ?? "");
  const [reason, setReason] = useState("");
  const [report, setReport] = useState<DeletionReport | null>(null);
  const [executing, setExecuting] = useState(false);

  const tenantId = toOptionalNumber(tenantInput);
  const simulatedFor = report?.dry_run ? report.tenant_id : undefined;
  const canExecute = !!tenantId && simulatedFor === tenantId && reason.trim().length > 0;

  return (
    <>
      <PageHeader title="Eliminación de datos" description="Borrado de los datos de un tenant en todos los servicios de Senti." />

      <Card>
        <CardHeader>
          <CardTitle>Borrar datos de un tenant</CardTitle>
          <CardDescription>
            Primero simula el borrado para ver qué se eliminaría en cada servicio. Solo después de simular se puede ejecutar.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr]">
            <Field label="Tenant ID">
              <Input
                type="number"
                min={1}
                value={tenantInput}
                onChange={(e) => {
                  setTenantInput(e.target.value);
                  setReport(null);
                }}
              />
            </Field>
            <Field label="Motivo" hint="Queda registrado junto con tu usuario.">
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Solicitud del cliente, cuenta de prueba…" />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!tenantId || simulate.isPending}
              onClick={() =>
                tenantId &&
                simulate.mutate({ tenantId, reason: reason.trim() || undefined }, notify<DeletionReport>("Simulación lista", setReport))
              }
            >
              {simulate.isPending ? <Spinner /> : <FlaskConicalIcon />} Simular
            </Button>
            <Button variant="destructive" disabled={!canExecute} onClick={() => setExecuting(true)}>
              <Trash2Icon /> Ejecutar borrado
            </Button>
            {tenantId && (
              <Link href={`/tenants/${tenantId}`} className="self-center text-sm text-muted-foreground underline-offset-2 hover:underline">
                Ver tenant #{tenantId}
              </Link>
            )}
          </div>
          {report && <ReportView report={report} />}
        </CardContent>
      </Card>

      <Card className="pb-0">
        <CardHeader>
          <CardTitle>Borrados programados</CardTitle>
          <CardDescription>Tenants con suscripción terminada cuyos datos se borrarán en la fecha indicada.</CardDescription>
        </CardHeader>
        <QueryView query={scheduled} isEmpty={(d) => !d.length} emptyMessage="No hay borrados programados">
          {(rows) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Fecha de borrado</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Borrado el</TableHead>
                  <TableHead>Último error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.tenant_id}>
                    <TableCell>
                      <Link href={`/tenants/${d.tenant_id}`} className="underline-offset-2 hover:underline">
                        #{d.tenant_id}
                      </Link>
                    </TableCell>
                    <TableCell>{formatDateTime(d.data_deletion_at)}</TableCell>
                    <TableCell>
                      <StatusBadge kind="deletion" value={d.deletion_status} />
                    </TableCell>
                    <TableCell>{formatDateTime(d.data_deleted_at)}</TableCell>
                    <TableCell className="max-w-64 truncate text-red-700" title={d.last_error ?? undefined}>
                      {d.last_error || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryView>
      </Card>

      {executing && tenantId && (
        <ExecuteDialog tenantId={tenantId} reason={reason.trim()} onClose={() => setExecuting(false)} onDone={setReport} />
      )}
    </>
  );
}
