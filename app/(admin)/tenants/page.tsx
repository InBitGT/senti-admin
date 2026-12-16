"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, QueryView, StatCard } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Input, Label, NativeSelect } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { formatDate } from "@/lib/format";
import { useBusinessTypes, useTenants } from "@/src/hooks";
import type { Tenant } from "@/src/types";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type View = "all" | "no-type" | "no-owner";

function BulkBusinessTypeDialog({
  tenantIds,
  onClose,
}: {
  tenantIds: number[];
  onClose: () => void;
}) {
  const { setBusinessType } = useTenants();
  const businessTypes = useBusinessTypes().list;
  const [businessTypeId, setBusinessTypeId] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(true);

  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Asignar tipo de negocio"
      description={`${tenantIds.length} tenant(s) seleccionado(s).`}
      confirmLabel="Asignar"
      disabled={!businessTypeId}
      pending={setBusinessType.isPending}
      onConfirm={() =>
        setBusinessType.mutate(
          { tenantIds, businessTypeId: Number(businessTypeId), onlyMissing },
          notify("Tipo de negocio asignado", onClose),
        )
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Tipo de negocio">
          <NativeSelect value={businessTypeId} onChange={(e) => setBusinessTypeId(e.target.value)}>
            <option value="">Selecciona…</option>
            {(businessTypes.data ?? []).map((bt) => (
              <option key={bt.id} value={bt.id}>
                {bt.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Label>
          <Checkbox checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          Solo a los que no tienen tipo de negocio
        </Label>
      </div>
    </ConfirmDialog>
  );
}

export default function TenantsPage() {
  const router = useRouter();
  const { list, migrationStatus } = useTenants();
  const businessTypes = useBusinessTypes().list;
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  const [selected, setSelected] = useState<number[]>([]);
  const [assigning, setAssigning] = useState(false);

  const m = migrationStatus.data;
  const typeName = useMemo(() => {
    const map = new Map((businessTypes.data ?? []).map((bt) => [bt.id, bt.name]));
    return (id: number | null) => (id ? (map.get(id) ?? `#${id}`) : null);
  }, [businessTypes.data]);

  const filter = (tenants: Tenant[]) => {
    const q = search.trim().toLowerCase();
    const withoutOwner = new Set(m?.tenant_ids_without_owner ?? []);
    return tenants.filter((t) => {
      if (view === "no-type" && t.business_type_id) return false;
      if (view === "no-owner" && !withoutOwner.has(t.id)) return false;
      if (!q) return true;
      return [String(t.id), t.code, t.name, t.nit, t.email].some((v) => v?.toLowerCase().includes(q));
    });
  };

  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <>
      <PageHeader
        title="Tenants"
        description="Empresas registradas en Senti."
        actions={
          selected.length > 0 && (
            <Button onClick={() => setAssigning(true)}>Asignar tipo de negocio ({selected.length})</Button>
          )
        }
      />

      {m && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Tenants totales" value={m.tenants_total} />
          <StatCard label="Sin tipo de negocio" value={m.tenants_without_business_type} tone={m.tenants_without_business_type ? "warning" : "success"} />
          <StatCard label="Sin dueño" value={m.tenants_without_owner} tone={m.tenants_without_owner ? "warning" : "success"} />
          <StatCard label="Usuarios sin workspace" value={m.users_without_workspace} tone={m.users_without_workspace ? "warning" : "success"} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          value={view}
          onChange={(v) => {
            setView(v);
            setSelected([]);
          }}
          items={[
            { value: "all", label: "Todos" },
            { value: "no-type", label: "Sin tipo de negocio" },
            { value: "no-owner", label: "Sin dueño" },
          ]}
        />
        <Input className="w-64" placeholder="Buscar por nombre, código, NIT o correo" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.length} emptyMessage="No hay tenants registrados">
          {(tenants) => {
            const rows = filter(tenants);
            const allSelected = rows.length > 0 && rows.every((t) => selected.includes(t.id));
            return rows.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">Ningún tenant coincide con el filtro</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">
                      <Checkbox
                        aria-label="Seleccionar todos"
                        checked={allSelected}
                        onChange={() => setSelected(allSelected ? [] : rows.map((t) => t.id))}
                      />
                    </TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Tipo de negocio</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Creado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((t) => (
                    <TableRow key={t.id} data-clickable onClick={() => router.push(`/tenants/${t.id}`)}>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Seleccionar ${t.name}`} checked={selected.includes(t.id)} onChange={() => toggle(t.id)} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">#{t.id}</TableCell>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell className="font-mono text-xs">{t.code}</TableCell>
                      <TableCell>{typeName(t.business_type_id) ?? <Badge variant="warning">Sin tipo</Badge>}</TableCell>
                      <TableCell className="text-muted-foreground">{t.email || t.phone || "—"}</TableCell>
                      <TableCell>
                        <ActiveBadge active={t.status} />
                      </TableCell>
                      <TableCell>{formatDate(t.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            );
          }}
        </QueryView>
      </Card>

      {assigning && (
        <BulkBusinessTypeDialog
          tenantIds={selected}
          onClose={() => {
            setAssigning(false);
            setSelected([]);
          }}
        />
      )}
    </>
  );
}
