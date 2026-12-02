"use client";

import { ErrorState, LoadingRows, PageHeader, StatCard } from "@/components/common/page";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/format";
import { useOperationsStatus, useTenants } from "@/src/hooks";
import { CheckCircle2Icon, RadioTowerIcon, XCircleIcon } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const { alerts, health, ping } = useOperationsStatus();
  const { migrationStatus } = useTenants();

  const a = alerts.data;
  const h = ping.data ?? health.data;
  const m = migrationStatus.data;

  return (
    <>
      <PageHeader title="Panel" description="Estado general de la operación y la pasarela de pagos." />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Alertas</h2>
          <Link href="/webhooks" className="text-sm text-muted-foreground hover:text-foreground">
            Ver webhooks →
          </Link>
        </div>
        {alerts.isError ? (
          <ErrorState error={alerts.error} onRetry={() => alerts.refetch()} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Procesamiento fallido" value={a?.processing_failed ?? "…"} tone={a?.processing_failed ? "danger" : "default"} />
            <StatCard label="Reenvío fallido" value={a?.forward_failed ?? "…"} tone={a?.forward_failed ? "danger" : "default"} />
            <StatCard label="Reintentos agotados" value={a?.exhausted ?? "…"} tone={a?.exhausted ? "danger" : "default"} />
            <StatCard label="Atascados" value={a?.stuck ?? "…"} tone={a?.stuck ? "warning" : "default"} />
            <StatCard label="Disputas abiertas" value={a?.open_disputes ?? "…"} tone={a?.open_disputes ? "warning" : "default"} />
            <StatCard label="Alertas pendientes" value={a?.pending_alerts ?? "…"} tone={a?.pending_alerts ? "warning" : "default"} />
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-1">
              <CardTitle>Recurrente</CardTitle>
              <CardDescription>Configuración de la pasarela de pagos</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => ping.mutate()} disabled={ping.isPending}>
              {ping.isPending ? <Spinner /> : <RadioTowerIcon />}
              Probar conexión
            </Button>
          </CardHeader>
          <CardContent>
            {health.isPending ? (
              <LoadingRows rows={3} />
            ) : health.isError ? (
              <ErrorState error={health.error} onRetry={() => health.refetch()} />
            ) : h ? (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Entorno</dt>
                  <dd className="flex items-center gap-2">
                    {h.app_env}
                    {h.production && <Badge variant="info">producción</Badge>}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Llaves</dt>
                  <dd>
                    <Badge variant={h.key_mode === "live" ? "success" : h.key_mode === "test" ? "warning" : "danger"}>
                      {h.key_mode}
                    </Badge>
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">API URL</dt>
                  <dd className="font-mono text-xs break-all">{h.api_url || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Webhook</dt>
                  <dd className="flex items-center gap-1.5">
                    {h.webhook_configured ? (
                      <><CheckCircle2Icon className="size-4 text-emerald-600" /> Configurado</>
                    ) : (
                      <><XCircleIcon className="size-4 text-red-600" /> Sin configurar</>
                    )}
                  </dd>
                </div>
                {h.ping && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Ping</dt>
                    <dd>{h.ping}</dd>
                  </div>
                )}
                {h.config_error && (
                  <div className="col-span-2 rounded-md bg-red-50 p-2 text-xs text-red-700">{h.config_error}</div>
                )}
                {ping.isError && (
                  <div className="col-span-2 rounded-md bg-red-50 p-2 text-xs text-red-700">{errorMessage(ping.error)}</div>
                )}
              </dl>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-1">
              <CardTitle>Migración de tenants</CardTitle>
              <CardDescription>Datos pendientes de completar</CardDescription>
            </div>
            <Link href="/tenants" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Ver tenants
            </Link>
          </CardHeader>
          <CardContent>
            {migrationStatus.isPending ? (
              <LoadingRows rows={3} />
            ) : migrationStatus.isError ? (
              <ErrorState error={migrationStatus.error} onRetry={() => migrationStatus.refetch()} />
            ) : m ? (
              <div className="grid grid-cols-2 gap-3">
                <StatCard label="Tenants totales" value={m.tenants_total} />
                <StatCard label="Sin tipo de negocio" value={m.tenants_without_business_type} tone={m.tenants_without_business_type ? "warning" : "success"} />
                <StatCard label="Sin propietario" value={m.tenants_without_owner} tone={m.tenants_without_owner ? "warning" : "success"} />
                <StatCard label="Usuarios sin workspace" value={m.users_without_workspace} tone={m.users_without_workspace ? "warning" : "success"} />
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
