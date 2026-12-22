"use client";

import { notify } from "@/components/common/mutation";
import { ErrorState, LoadingRows, PageHeader } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMenuModules, usePermissions, useRole } from "@/src/hooks";
import type { MenuModule, RoleModule } from "@/src/types";
import { CornerDownRightIcon } from "lucide-react";
import { use, useMemo, useState } from "react";

const PERMISSION_LABELS: Record<string, string> = {
  read: "Ver",
  create: "Crear",
  update: "Editar",
  delete: "Eliminar",
};

type Access = Map<number, Set<string>>;

const toAccess = (modules: RoleModule[]): Access => new Map(modules.map((m) => [m.module_id, new Set(m.permissions)]));

const sameAccess = (a: Access, b: Access) => {
  if (a.size !== b.size) return false;
  for (const [id, perms] of a) {
    const other = b.get(id);
    if (!other || other.size !== perms.size || [...perms].some((p) => !other.has(p))) return false;
  }
  return true;
};

export default function RoleAccessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const roleId = Number(id);
  const { detail, modules, setModules } = useRole(roleId);
  const menu = useMenuModules().list;
  const permissions = usePermissions();
  const [draft, setDraft] = useState<Access | null>(null);

  const saved = useMemo(() => (modules.data ? toAccess(modules.data.modules) : null), [modules.data]);
  const access = draft ?? saved;
  const keys = useMemo(() => (permissions.data ?? []).map((p) => p.key), [permissions.data]);

  const tree = useMemo(() => {
    const active = (menu.data ?? []).filter((m) => m.active);
    const roots = active.filter((m) => m.parent_id === null);
    return roots.map((root) => ({ root, children: active.filter((c) => c.parent_id === root.id) }));
  }, [menu.data]);

  const leaves = useMemo(
    () => tree.flatMap(({ root, children }) => (children.length ? children : [root])),
    [tree],
  );
  const leafIds = useMemo(() => new Set(leaves.map((m) => m.id)), [leaves]);

  const update = (fn: (next: Access) => void) => {
    const next: Access = new Map([...(access ?? new Map())].map(([k, v]) => [k, new Set(v)]));
    fn(next);
    for (const [k, v] of next) if (v.size === 0) next.delete(k);
    setDraft(next);
  };

  const toggle = (moduleId: number, key: string, on: boolean) =>
    update((next) => {
      const set = next.get(moduleId) ?? new Set<string>();
      if (on) {
        set.add(key);
        if (key !== "read" && keys.includes("read")) set.add("read");
      } else if (key === "read") {
        set.clear();
      } else {
        set.delete(key);
      }
      next.set(moduleId, set);
    });

  const setRow = (moduleIds: number[], on: boolean) =>
    update((next) => {
      for (const mid of moduleIds) next.set(mid, on ? new Set(keys) : new Set());
    });

  const setColumn = (key: string, on: boolean) =>
    update((next) => {
      for (const m of leaves) {
        const set = next.get(m.id) ?? new Set<string>();
        if (on) {
          set.add(key);
          if (key !== "read" && keys.includes("read")) set.add("read");
        } else if (key === "read") {
          set.clear();
        } else {
          set.delete(key);
        }
        next.set(m.id, set);
      }
    });

  const has = (moduleId: number, key: string) => access?.get(moduleId)?.has(key) ?? false;
  const fullRow = (ids: number[]) => ids.length > 0 && ids.every((mid) => keys.every((k) => has(mid, k)));
  const fullColumn = (key: string) => leaves.length > 0 && leaves.every((m) => has(m.id, key));
  const visibleCount = leaves.filter((m) => (access?.get(m.id)?.size ?? 0) > 0).length;
  const dirty = !!draft && !!saved && !sameAccess(draft, saved);

  const save = () => {
    if (!access) return;
    const payload: RoleModule[] = [];
    for (const [moduleId, perms] of access) {
      if (perms.size === 0) continue;
      payload.push({ module_id: moduleId, permissions: keys.filter((k) => perms.has(k)) });
    }
    for (const [moduleId, perms] of saved ?? new Map<number, Set<string>>()) {
      if (!leafIds.has(moduleId) && !access.has(moduleId)) {
        payload.push({ module_id: moduleId, permissions: [...perms] });
      }
    }
    setModules.mutate({ id: roleId, modules: payload }, notify("Accesos actualizados", () => setDraft(null)));
  };

  const loading = detail.isPending || modules.isPending || menu.isPending || permissions.isPending;
  const error = detail.error ?? modules.error ?? menu.error ?? permissions.error;

  const row = (m: MenuModule, depth: number) => (
    <TableRow key={m.id}>
      <TableCell>
        <span className="flex items-center gap-2" style={{ paddingLeft: depth * 20 }}>
          {depth > 0 && <CornerDownRightIcon className="size-3.5 text-muted-foreground" />}
          <span className="font-medium">{m.name}</span>
          {m.path && <span className="font-mono text-xs text-muted-foreground">{m.path}</span>}
        </span>
      </TableCell>
      {keys.map((k) => (
        <TableCell key={k} className="text-center">
          <Checkbox
            checked={has(m.id, k)}
            onChange={(e) => toggle(m.id, k, e.target.checked)}
            aria-label={`${PERMISSION_LABELS[k] ?? k} ${m.name}`}
          />
        </TableCell>
      ))}
      <TableCell className="text-center">
        <Checkbox checked={fullRow([m.id])} onChange={(e) => setRow([m.id], e.target.checked)} aria-label={`Todo ${m.name}`} />
      </TableCell>
    </TableRow>
  );

  return (
    <>
      <PageHeader
        back={{ href: "/roles", label: "Tipos de usuario" }}
        title={
          <span className="flex items-center gap-2">
            {detail.data ? `Accesos de ${detail.data.name}` : "Accesos"}
            {detail.data && <ActiveBadge active={detail.data.active} />}
          </span>
        }
        description="Marca los módulos del menú que este tipo de usuario puede ver y qué acciones puede hacer en cada uno. Los módulos principales aparecen solos cuando tiene acceso a alguno de sus submódulos."
        actions={
          <div className="flex items-center gap-2">
            {dirty && (
              <Button variant="outline" onClick={() => setDraft(null)} disabled={setModules.isPending}>
                Descartar
              </Button>
            )}
            <Button onClick={save} disabled={!dirty || setModules.isPending || !detail.data?.active}>
              {setModules.isPending && <Spinner />}
              Guardar cambios
            </Button>
          </div>
        }
      />

      {error ? (
        <ErrorState error={error} onRetry={() => [detail, modules, menu, permissions].forEach((q) => q.refetch())} />
      ) : loading ? (
        <LoadingRows rows={8} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="info">{visibleCount} de {leaves.length} módulos visibles</Badge>
            {detail.data && <span>{detail.data.users_count} usuario(s) con este tipo</span>}
            {dirty && <Badge variant="warning">Cambios sin guardar</Badge>}
          </div>

          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  {keys.map((k) => (
                    <TableHead key={k} className="text-center">
                      <label className="flex flex-col items-center gap-1">
                        {PERMISSION_LABELS[k] ?? k}
                        <Checkbox
                          checked={fullColumn(k)}
                          onChange={(e) => setColumn(k, e.target.checked)}
                          aria-label={`Todos: ${PERMISSION_LABELS[k] ?? k}`}
                        />
                      </label>
                    </TableHead>
                  ))}
                  <TableHead className="text-center">Todo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tree.map(({ root, children }) =>
                  children.length ? (
                    [
                      <TableRow key={`g-${root.id}`} className="bg-muted/40">
                        <TableCell className="font-semibold">{root.name}</TableCell>
                        {keys.map((k) => (
                          <TableCell key={k} />
                        ))}
                        <TableCell className="text-center">
                          <Checkbox
                            checked={fullRow(children.map((c) => c.id))}
                            onChange={(e) => setRow(children.map((c) => c.id), e.target.checked)}
                            aria-label={`Todo ${root.name}`}
                          />
                        </TableCell>
                      </TableRow>,
                      ...children.map((c) => row(c, 1)),
                    ]
                  ) : (
                    row(root, 0)
                  ),
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </>
  );
}
