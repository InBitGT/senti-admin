"use client";

import { StatusChips } from "@/components/common/filters";
import { notify } from "@/components/common/mutation";
import { PageHeader, Pagination, QueryView, StatCard } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { useOperationsStatus, useWebhookEvents } from "@/src/hooks";
import type { ForwardStatus, ProcessingStatus } from "@/src/types";
import { RadioTowerIcon, RotateCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const SORTS = [
  { value: "", label: "Más recientes" },
  { value: "received_at", label: "Más antiguos" },
  { value: "-attempts", label: "Más intentos" },
  { value: "event_type", label: "Tipo de evento" },
];

function RecurrenteStatus() {
  const { health, ping } = useOperationsStatus();
  const h = ping.data ?? health.data;
  if (!h) return null;
  const pingOk = h.ping === "ok";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm shadow-xs">
      <span className="font-medium">Recurrente</span>
      <Badge variant={h.key_mode === "live" ? "success" : h.key_mode === "test" ? "info" : "danger"}>
        {h.key_mode === "live" ? "Producción" : h.key_mode === "test" ? "Pruebas" : "Sin llave"}
      </Badge>
      <Badge variant={h.webhook_configured ? "success" : "danger"}>
        {h.webhook_configured ? "Firma de webhook configurada" : "Falta RECURRENTE_WEBHOOK_SECRET"}
      </Badge>
      {h.config_error && <Badge variant="danger">{h.config_error}</Badge>}
      {h.ping && <Badge variant={pingOk ? "success" : "danger"}>{pingOk ? "API responde" : h.ping}</Badge>}
      <span className="font-mono text-xs text-muted-foreground">{h.api_url}</span>
      <Button variant="outline" size="sm" className="ml-auto" disabled={ping.isPending} onClick={() => ping.mutate()}>
        {ping.isPending ? <Spinner /> : <RadioTowerIcon />} Probar conexión
      </Button>
    </div>
  );
}

export default function WebhooksPage() {
  const router = useRouter();
  const { alerts } = useOperationsStatus();
  const [processing, setProcessing] = useState<ProcessingStatus[]>([]);
  const [forward, setForward] = useState<ForwardStatus[]>([]);
  const [eventInput, setEventInput] = useState("");
  const [eventType, setEventType] = useState<string | undefined>();
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);

  const { list, reprocess } = useWebhookEvents({
    processing_status: processing,
    forward_status: forward,
    event_type: eventType,
    sort: sort || undefined,
    page,
    page_size: 20,
  });
  const a = alerts.data;

  return (
    <>
      <PageHeader title="Webhooks" description="Eventos que Recurrente envía por Svix a transaction-service." />

      <RecurrenteStatus />

      {a && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Procesamiento fallido" value={a.processing_failed} tone={a.processing_failed ? "danger" : "success"} />
          <StatCard label="Reenvío fallido" value={a.forward_failed} tone={a.forward_failed ? "danger" : "success"} />
          <StatCard label="Sin más reintentos" value={a.exhausted} tone={a.exhausted ? "danger" : "success"} />
          <StatCard label="Atascados" value={a.stuck} tone={a.stuck ? "warning" : "success"} />
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setEventType(eventInput.trim() || undefined);
            }}
          >
            <Input className="w-56" placeholder="Tipo de evento (ej. intent.succeeded)" value={eventInput} onChange={(e) => setEventInput(e.target.value)} />
            <Button type="submit" variant="secondary">Filtrar</Button>
          </form>
          <NativeSelect
            className="w-40"
            aria-label="Orden"
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <StatusChips
          kind="processing"
          label="Procesamiento"
          value={processing}
          onChange={(v) => {
            setPage(1);
            setProcessing(v);
          }}
        />
        <StatusChips
          kind="forward"
          label="Reenvío"
          value={forward}
          onChange={(v) => {
            setPage(1);
            setForward(v);
          }}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se han recibido eventos">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Evento</TableHead>
                    <TableHead>Procesamiento</TableHead>
                    <TableHead>Reenvío</TableHead>
                    <TableHead>Intentos</TableHead>
                    <TableHead>Último error</TableHead>
                    <TableHead>Recibido</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((e) => {
                    const canReprocess = e.processing_status === "failed" || e.forward_status === "failed";
                    return (
                      <TableRow key={e.id} data-clickable onClick={() => router.push(`/webhooks/${e.id}`)}>
                        <TableCell className="font-mono text-xs">#{e.id}</TableCell>
                        <TableCell className="font-mono text-xs">{e.event_type || "—"}</TableCell>
                        <TableCell>
                          <StatusBadge kind="processing" value={e.processing_status} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="forward" value={e.forward_status} />
                        </TableCell>
                        <TableCell className="tabular-nums">{e.attempts}</TableCell>
                        <TableCell className="max-w-64 truncate text-red-700" title={e.last_error ?? undefined}>
                          {e.last_error || <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>{formatDateTime(e.received_at)}</TableCell>
                        <TableCell className="text-right" onClick={(ev) => ev.stopPropagation()}>
                          {canReprocess && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={reprocess.isPending && reprocess.variables === e.id}
                              onClick={() => reprocess.mutate(e.id, notify(`Evento #${e.id} reprocesado`))}
                            >
                              <RotateCwIcon /> Reprocesar
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
