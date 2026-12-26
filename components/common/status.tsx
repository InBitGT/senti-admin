import { Badge, type BadgeVariant } from "@/components/ui/badge";

type StatusMap = Record<string, [string, BadgeVariant]>;

const maps = {
  subscription: {
    incomplete: ["Incompleta", "warning"],
    active: ["Activa", "success"],
    past_due: ["Vencida", "danger"],
    paused: ["Pausada", "info"],
    canceled: ["Cancelada", "secondary"],
    expired: ["Expirada", "secondary"],
  },
  payment: {
    pending: ["Pendiente", "warning"],
    succeeded: ["Exitoso", "success"],
    failed: ["Fallido", "danger"],
    refunded: ["Reembolsado", "info"],
    disputed: ["En disputa", "danger"],
  },
  refund: {
    pending: ["Pendiente", "warning"],
    succeeded: ["Exitoso", "success"],
    failed: ["Fallido", "danger"],
    voided: ["Anulado", "secondary"],
  },
  sync: {
    pending: ["Pendiente", "warning"],
    synced: ["Sincronizado", "success"],
    error: ["Error", "danger"],
  },
  addon: {
    pending: ["Pendiente", "warning"],
    active: ["Activo", "success"],
    removing: ["Removiendo", "info"],
    removed: ["Removido", "secondary"],
    failed: ["Fallido", "danger"],
  },
  processing: {
    received: ["Recibido", "secondary"],
    processing: ["Procesando", "info"],
    processed: ["Procesado", "success"],
    failed: ["Fallido", "danger"],
    ignored: ["Ignorado", "outline"],
  },
  forward: {
    pending: ["Pendiente", "warning"],
    sent: ["Enviado", "success"],
    failed: ["Fallido", "danger"],
    skipped: ["Omitido", "outline"],
  },
  deletion: {
    pending: ["Pendiente", "warning"],
    dry_run: ["Simulado", "info"],
    done: ["Completado", "success"],
    failed: ["Fallido", "danger"],
    canceled: ["Cancelado", "secondary"],
  },
  announcement: {
    live: ["Publicado", "success"],
    scheduled: ["Programado", "info"],
    expired: ["Finalizado", "secondary"],
    inactive: ["Pausado", "outline"],
  },
  campaign: {
    draft: ["Borrador", "secondary"],
    sending: ["Enviando", "info"],
    sent: ["Enviada", "success"],
    partial: ["Con fallos", "warning"],
    failed: ["Fallida", "danger"],
  },
  emailSend: {
    pending: ["Pendiente", "secondary"],
    queued: ["En cola", "info"],
    sending: ["Enviando", "info"],
    sent: ["Enviado", "success"],
    retrying: ["Reintentando", "warning"],
    failed: ["Fallido", "danger"],
  },
} satisfies Record<string, StatusMap>;

export type StatusKind = keyof typeof maps;

export const statusOptions = (kind: StatusKind) =>
  Object.entries(maps[kind] as StatusMap).map(([value, [label]]) => ({ value, label }));

export function StatusBadge({ kind, value }: { kind: StatusKind; value: string | null | undefined }) {
  if (!value) return <Badge variant="outline">—</Badge>;
  const [label, variant] = (maps[kind] as StatusMap)[value] ?? [value, "outline"];
  return <Badge variant={variant}>{label}</Badge>;
}

export function ActiveBadge({ active, on = "Activo", off = "Inactivo" }: { active: boolean; on?: string; off?: string }) {
  return <Badge variant={active ? "success" : "secondary"}>{active ? on : off}</Badge>;
}
