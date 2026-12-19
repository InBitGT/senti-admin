"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { DescriptionList, Field, PageHeader, QueryView } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/format";
import { useBusinessTypes, useTenant, useTenants } from "@/src/hooks";
import type { Tenant, TenantMember } from "@/src/types";
import { CrownIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";

type EditableField = "name" | "code" | "nit" | "phone" | "email";

const FIELDS: { key: EditableField; label: string; type?: string }[] = [
  { key: "name", label: "Nombre" },
  { key: "code", label: "Código" },
  { key: "nit", label: "NIT" },
  { key: "phone", label: "Teléfono", type: "tel" },
  { key: "email", label: "Correo", type: "email" },
];

function EditTenantDialog({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const { update } = useTenants();
  const businessTypes = useBusinessTypes().list;
  const [values, setValues] = useState<Record<EditableField, string>>({
    name: tenant.name ?? "",
    code: tenant.code ?? "",
    nit: tenant.nit ?? "",
    phone: tenant.phone ?? "",
    email: tenant.email ?? "",
  });
  const [businessTypeId, setBusinessTypeId] = useState(tenant.business_type_id ? String(tenant.business_type_id) : "");

  const changes: Partial<Tenant> = {};
  for (const { key } of FIELDS) {
    const next = values[key].trim();
    if (next !== (tenant[key] ?? "")) changes[key] = next;
  }
  if (businessTypeId && Number(businessTypeId) !== tenant.business_type_id) {
    changes.business_type_id = Number(businessTypeId);
  }
  const hasChanges = Object.keys(changes).length > 0;

  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Editar tenant"
      confirmLabel="Guardar"
      disabled={!hasChanges || !values.name.trim() || !values.code.trim()}
      pending={update.isPending}
      onConfirm={() => update.mutate({ id: tenant.id, data: changes }, notify("Tenant actualizado", onClose))}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, type }) => (
          <Field key={key} label={label}>
            <Input type={type} value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
          </Field>
        ))}
        <Field label="Tipo de negocio">
          <NativeSelect value={businessTypeId} onChange={(e) => setBusinessTypeId(e.target.value)}>
            <option value="">Sin asignar</option>
            {(businessTypes.data ?? []).map((bt) => (
              <option key={bt.id} value={bt.id}>
                {bt.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
    </ConfirmDialog>
  );
}

function AssignOwnerDialog({ tenantId, member, onClose }: { tenantId: number; member: TenantMember; onClose: () => void }) {
  const { assignOwner } = useTenants();
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Asignar dueño"
      description={`${member.first_name} ${member.last_name} (${member.email}) pasará a ser el dueño del tenant.`}
      confirmLabel="Asignar dueño"
      pending={assignOwner.isPending}
      onConfirm={() => assignOwner.mutate({ id: tenantId, userId: member.user_id }, notify("Dueño asignado", onClose))}
    />
  );
}

export default function TenantPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { detail, members } = useTenant(id);
  const ownerId = members.data?.find((m) => m.is_owner)?.user_id;
  const businessTypes = useBusinessTypes().list;
  const [editing, setEditing] = useState(false);
  const [newOwner, setNewOwner] = useState<TenantMember | null>(null);

  const typeName = (btId: number | null) =>
    btId ? ((businessTypes.data ?? []).find((bt) => bt.id === btId)?.name ?? `#${btId}`) : null;

  return (
    <QueryView query={detail} emptyMessage="Tenant no encontrado" rows={6}>
      {(t) => (
        <>
          <PageHeader
            back={{ href: "/tenants", label: "Tenants" }}
            title={
              <span className="flex items-center gap-2">
                {t.name}
                <ActiveBadge active={t.status} />
              </span>
            }
            description={`Tenant #${t.id} · ${t.code}`}
            actions={
              <>
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <PencilIcon /> Editar
                </Button>
                <Link href={`/deletions?tenant_id=${t.id}`} className={buttonVariants({ variant: "destructive" })}>
                  <Trash2Icon /> Eliminar datos
                </Link>
              </>
            }
          />

          <Card>
            <CardHeader>
              <CardTitle>Datos del tenant</CardTitle>
            </CardHeader>
            <CardContent>
              <DescriptionList
                items={[
                  ["Nombre", t.name],
                  ["Código", <span key="code" className="font-mono text-xs">{t.code}</span>],
                  ["Tipo de negocio", typeName(t.business_type_id) ?? <Badge key="bt" variant="warning">Sin tipo</Badge>],
                  ["NIT", t.nit || "—"],
                  ["Teléfono", t.phone || "—"],
                  ["Correo", t.email || "—"],
                  ["Creado", formatDate(t.created_at)],
                ]}
              />
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`/subscriptions?tenant_id=${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Ver suscripciones
            </Link>
            <Link href={`/payments?tenant_id=${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Ver pagos
            </Link>
            <Link
              href={
                ownerId ? `/billing-customers?owner_user_id=${ownerId}` : `/billing-customers?tenant_id=${t.id}`
              }
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Ver datos de facturación
            </Link>
          </div>

          <Card className="pb-0">
            <CardHeader>
              <CardTitle>Miembros</CardTitle>
            </CardHeader>
            <QueryView query={members} isEmpty={(d) => !d.length} emptyMessage="El tenant no tiene miembros">
              {(rows) => (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Correo</TableHead>
                      <TableHead>Rol</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Último acceso</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((m) => (
                      <TableRow key={m.user_id}>
                        <TableCell>
                          <div className="flex items-center gap-2 font-medium">
                            {m.first_name} {m.last_name}
                            {m.is_owner && (
                              <Badge variant="info">
                                <CrownIcon className="size-3" /> Dueño
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">@{m.username}</div>
                        </TableCell>
                        <TableCell>{m.email}</TableCell>
                        <TableCell>{m.role_name}</TableCell>
                        <TableCell>
                          <ActiveBadge active={m.is_active} />
                        </TableCell>
                        <TableCell>{formatDateTime(m.last_access_at)}</TableCell>
                        <TableCell className="text-right">
                          {!m.is_owner && m.is_active && (
                            <Button variant="outline" size="sm" onClick={() => setNewOwner(m)}>
                              Hacer dueño
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </QueryView>
          </Card>

          {editing && <EditTenantDialog tenant={t} onClose={() => setEditing(false)} />}
          {newOwner && <AssignOwnerDialog tenantId={t.id} member={newOwner} onClose={() => setNewOwner(null)} />}
        </>
      )}
    </QueryView>
  );
}
