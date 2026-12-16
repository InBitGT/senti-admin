"use client";

import { notify } from "@/components/common/mutation";
import { DescriptionList, PageHeader, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { useWebhookEvent, useWebhookEvents } from "@/src/hooks";
import { CopyIcon, RotateCwIcon } from "lucide-react";
import { use } from "react";
import { toast } from "@/components/common/toaster";

export default function WebhookEventPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const detail = useWebhookEvent(id);
  const { reprocess } = useWebhookEvents();

  return (
    <QueryView query={detail} emptyMessage="Evento no encontrado" rows={6}>
      {(e) => {
        const payload = e.payload === undefined || e.payload === null ? null : JSON.stringify(e.payload, null, 2);
        return (
          <>
            <PageHeader
              back={{ href: "/webhooks", label: "Webhooks" }}
              title={
                <span className="flex items-center gap-2">
                  Evento #{e.id}
                  <span className="font-mono text-base font-normal text-muted-foreground">{e.event_type || "—"}</span>
                </span>
              }
              actions={
                <Button
                  variant="outline"
                  disabled={reprocess.isPending}
                  onClick={() => reprocess.mutate(e.id, notify("Evento reprocesado", () => detail.refetch()))}
                >
                  {reprocess.isPending ? <Spinner /> : <RotateCwIcon />} Reprocesar
                </Button>
              }
            />

            <Card>
              <CardHeader>
                <CardTitle>Estado</CardTitle>
              </CardHeader>
              <CardContent>
                <DescriptionList
                  items={[
                    ["Procesamiento", <StatusBadge key="p" kind="processing" value={e.processing_status} />],
                    ["Reenvío", <StatusBadge key="f" kind="forward" value={e.forward_status} />],
                    ["Intentos", e.attempts],
                    ["ID de Svix", <span key="svix" className="font-mono text-xs">{e.svix_id}</span>],
                    ["Recibido", formatDateTime(e.received_at)],
                    ["Procesado", formatDateTime(e.processed_at)],
                  ]}
                />
                {e.last_error && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    <div className="mb-1 text-xs font-medium">Último error</div>
                    <p className="break-words">{e.last_error}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Payload</CardTitle>
                {payload && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      navigator.clipboard.writeText(payload).then(
                        () => toast.success("Payload copiado"),
                        () => toast.error("No se pudo copiar"),
                      )
                    }
                  >
                    <CopyIcon /> Copiar
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {payload ? (
                  <pre className="max-h-[32rem] overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed">{payload}</pre>
                ) : (
                  <p className="text-sm text-muted-foreground">El evento no tiene payload guardado.</p>
                )}
              </CardContent>
            </Card>
          </>
        );
      }}
    </QueryView>
  );
}
