"use client";

import { CampaignEditor, EmailPreviewFrame, useEmailPreview } from "@/components/campaigns/campaign-editor";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { DescriptionList, ErrorState, Field, LoadingRows, PageHeader, Pagination, QueryView, StatCard } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { toast } from "@/components/common/toaster";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { errorMessage, formatDateTime } from "@/lib/format";
import { useCampaign, useCampaignRecipients, useCampaigns, useSession } from "@/src/hooks";
import type { Campaign, CampaignInput, RecipientStatus } from "@/src/types";
import { CopyIcon, EyeIcon, FlaskConicalIcon, RefreshCwIcon, RotateCcwIcon, SendIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useMemo, useState } from "react";

const AUDIENCE_LABELS: Record<string, string> = {
  all: "Todas las empresas activas",
  subscription: "Empresas por suscripción",
  tenants: "Empresas específicas",
};

const toInput = (c: Campaign): CampaignInput => ({
  name: c.name,
  subject: c.subject,
  preheader: c.preheader,
  from_name: c.from_name,
  reply_to: c.reply_to,
  blocks: c.blocks,
  audience: c.audience,
});

function TestDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { test } = useCampaign(id);
  const { claims } = useSession();
  const [to, setTo] = useState(claims?.email ?? "");
  const list = to
    .split(/[,\s]+/)
    .map((v) => v.trim())
    .filter(Boolean);

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Enviar prueba"
      description="Se envía la versión guardada, con los datos del primer destinatario de la audiencia y el asunto marcado como [Prueba]."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={test.isPending || list.length === 0 || list.length > 5}
            onClick={() => test.mutate({ id, to: list }, notify("Prueba enviada", onClose))}
          >
            {test.isPending && <Spinner />}
            Enviar prueba
          </Button>
        </>
      }
    >
      <Field label="Correos" hint="Hasta 5, separados por coma.">
        <Input value={to} onChange={(e) => setTo(e.target.value)} />
      </Field>
    </Dialog>
  );
}

function DraftView({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { claims } = useSession();
  const isAdmin = claims?.role === "admin";
  const { update, send } = useCampaign(campaign.id);
  const { remove, duplicate } = useCampaigns();
  const saved = useMemo(() => toInput(campaign), [campaign]);
  const [form, setForm] = useState<CampaignInput>(saved);
  const [testing, setTesting] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  return (
    <>
      <PageHeader
        title={campaign.name}
        description={<StatusBadge kind="campaign" value={campaign.campaign_status} />}
        back={{ href: "/campaigns", label: "Campañas" }}
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              <Trash2Icon /> Eliminar
            </Button>
            <Button
              variant="outline"
              disabled={duplicate.isPending}
              onClick={() => duplicate.mutate(campaign.id, notify<Campaign>("Campaña duplicada", (c) => router.push(`/campaigns/${c.id}`)))}
            >
              <CopyIcon /> Duplicar
            </Button>
            <Button variant="outline" disabled={dirty} onClick={() => setTesting(true)} title={dirty ? "Guarda los cambios primero" : undefined}>
              <FlaskConicalIcon /> Enviar prueba
            </Button>
            <Button
              variant="secondary"
              disabled={!dirty || update.isPending}
              onClick={() => update.mutate({ id: campaign.id, data: form }, notify("Cambios guardados"))}
            >
              {update.isPending && <Spinner />}
              Guardar
            </Button>
            {isAdmin && (
              <Button disabled={dirty} onClick={() => setConfirmSend(true)} title={dirty ? "Guarda los cambios primero" : undefined}>
                <SendIcon /> Enviar campaña
              </Button>
            )}
          </>
        }
      />
      <CampaignEditor value={form} onChange={setForm} />

      {testing && <TestDialog id={campaign.id} onClose={() => setTesting(false)} />}

      <ConfirmDialog
        open={confirmSend}
        onOpenChange={setConfirmSend}
        title="Enviar campaña"
        description={`Se enviará "${campaign.subject}" a: ${AUDIENCE_LABELS[campaign.audience.type]}. Después de enviarla ya no se puede editar.`}
        confirmLabel="Enviar ahora"
        pending={send.isPending}
        onConfirm={() => send.mutate(campaign.id, notify("Envío iniciado", () => setConfirmSend(false)))}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Eliminar borrador"
        description="El borrador se eliminará de la lista."
        confirmLabel="Eliminar"
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate(campaign.id, notify("Borrador eliminado", () => router.replace("/campaigns")))}
      />
    </>
  );
}

type RecipientTab = "" | RecipientStatus;

function ReportView({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { claims } = useSession();
  const isAdmin = claims?.role === "admin";
  const { send, refreshStatus } = useCampaign(campaign.id);
  const { duplicate } = useCampaigns();
  const [status, setStatus] = useState<RecipientTab>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showContent, setShowContent] = useState(false);
  const live = campaign.running || campaign.campaign_status === "sending";
  const recipients = useCampaignRecipients(campaign.id, { send_status: status || undefined, search: search || undefined, page, page_size: 25 }, live);
  const canRetry = isAdmin && !live && (campaign.campaign_status === "partial" || campaign.campaign_status === "failed");

  return (
    <>
      <PageHeader
        title={campaign.name}
        description={<StatusBadge kind="campaign" value={campaign.campaign_status} />}
        back={{ href: "/campaigns", label: "Campañas" }}
        actions={
          <>
            <Button variant="outline" onClick={() => setShowContent(true)}>
              <EyeIcon /> Ver contenido
            </Button>
            <Button
              variant="outline"
              disabled={duplicate.isPending}
              onClick={() => duplicate.mutate(campaign.id, notify<Campaign>("Campaña duplicada", (c) => router.push(`/campaigns/${c.id}`)))}
            >
              <CopyIcon /> Duplicar
            </Button>
            <Button
              variant="outline"
              disabled={refreshStatus.isPending}
              onClick={() => refreshStatus.mutate(campaign.id, notify("Estados actualizados"))}
            >
              {refreshStatus.isPending ? <Spinner /> : <RefreshCwIcon />}
              Actualizar estados
            </Button>
            {canRetry && (
              <Button
                disabled={send.isPending}
                onClick={() => send.mutate(campaign.id, { onSuccess: () => toast.success("Reintentando fallidos"), onError: (e) => toast.error(errorMessage(e)) })}
              >
                <RotateCcwIcon /> Reintentar fallidos
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Destinatarios" value={campaign.total_recipients} />
        <StatCard label="En cola" value={campaign.queued_count} hint={live ? "Enviando…" : undefined} />
        <StatCard label="Enviados" value={campaign.sent_count} tone="success" />
        <StatCard label="Fallidos" value={campaign.failed_count} tone={campaign.failed_count ? "danger" : "default"} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detalle</CardTitle>
        </CardHeader>
        <CardContent>
          <DescriptionList
            items={[
              ["Asunto", campaign.subject],
              ["Audiencia", AUDIENCE_LABELS[campaign.audience.type]],
              ["Destinatarios por empresa", campaign.audience.recipients === "members" ? "Todos los usuarios activos" : "Solo el dueño"],
              ["Remitente", campaign.from_name || "Por defecto"],
              ["Inicio del envío", formatDateTime(campaign.started_at)],
              ["Fin del envío", formatDateTime(campaign.finished_at)],
            ]}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
          items={[
            { value: "", label: "Todos" },
            { value: "queued", label: "En cola" },
            { value: "sent", label: "Enviados" },
            { value: "retrying", label: "Reintentando" },
            { value: "failed", label: "Fallidos" },
          ]}
        />
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <Input className="w-64" placeholder="Correo, empresa o nombre" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>
      </div>

      <Card className="py-0">
        <QueryView query={recipients} isEmpty={(d) => !d.data?.length} emptyMessage="Sin destinatarios">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Correo</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Detalle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">{r.email}</TableCell>
                      <TableCell>{[r.first_name, r.last_name].filter(Boolean).join(" ") || r.username || "—"}</TableCell>
                      <TableCell>
                        <div>{r.tenant_name || "—"}</div>
                        <div className="font-mono text-xs text-muted-foreground">#{r.tenant_id}</div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="emailSend" value={r.send_status} />
                      </TableCell>
                      <TableCell className="max-w-xs text-xs text-muted-foreground">{r.last_error || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={res.page} totalPages={res.total_pages} total={res.total} onChange={setPage} />
            </>
          )}
        </QueryView>
      </Card>

      {showContent && <ContentDialog campaign={campaign} onClose={() => setShowContent(false)} />}
    </>
  );
}

function ContentDialog({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) {
  const { html, error, pending } = useEmailPreview(campaign.subject, campaign.preheader, campaign.blocks);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={campaign.subject} className="max-w-3xl">
      <div className="overflow-y-auto">
        <EmailPreviewFrame html={html} error={error} pending={pending} />
      </div>
    </Dialog>
  );
}

export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { detail } = useCampaign(Number(id));

  if (detail.isPending) return <LoadingRows rows={6} />;
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const campaign = detail.data;
  if (campaign.campaign_status === "draft") return <DraftView key={campaign.update_at} campaign={campaign} />;
  return <ReportView campaign={campaign} />;
}
