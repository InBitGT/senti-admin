"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, QueryView } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { useMenuModules } from "@/src/hooks";
import type { MenuModule, MenuModuleInput } from "@/src/types";
import { CornerDownRightIcon, PencilIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";

type View = "active" | "inactive" | "all";

type Editing = { mode: "new"; parentId: number | null } | { mode: "edit"; module: MenuModule };

function ModuleForm({
  initial,
  isEdit,
  hasChildren,
  roots,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: MenuModuleInput;
  isEdit: boolean;
  hasChildren: boolean;
  roots: MenuModule[];
  pending: boolean;
  onSubmit: (data: MenuModuleInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof MenuModuleInput>(k: K, v: MenuModuleInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.name.trim().length > 0;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({
          ...form,
          name: form.name.trim(),
          path: form.path.trim(),
          icon: form.icon.trim(),
          description: form.description.trim(),
        });
      }}
    >
      <Field label="Nombre">
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Facturación" required />
      </Field>
      <Field
        label="Módulo padre"
        hint={hasChildren ? "Tiene submódulos, por eso debe seguir siendo un módulo principal." : "Déjalo vacío para un módulo principal."}
      >
        <NativeSelect
          value={form.parent_id ?? ""}
          disabled={hasChildren}
          onChange={(e) => set("parent_id", e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">— Módulo principal —</option>
          {roots.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ruta en la app" hint="Ej. /(config)/subscription. Vacía si solo agrupa submódulos.">
          <Input value={form.path} onChange={(e) => set("path", e.target.value)} placeholder="/(config)/subscription" />
        </Field>
        <Field label="Ícono" hint="Nombre del ícono de la app">
          <Input value={form.icon} onChange={(e) => set("icon", e.target.value)} placeholder="credit-card" />
        </Field>
      </div>
      <Field label="Descripción">
        <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <Field label="Marcar como nuevo hasta" hint="La app muestra un punto azul en esta sección hasta esa fecha. Vacío = no es nuevo.">
        <div className="flex gap-2">
          <Input type="date" className="w-44" value={form.new_until ?? ""} onChange={(e) => set("new_until", e.target.value)} />
          {form.new_until && (
            <Button type="button" variant="ghost" onClick={() => set("new_until", "")}>
              Quitar
            </Button>
          )}
        </div>
      </Field>
      {isEdit && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.active ?? true} onChange={(e) => set("active", e.target.checked)} />
          Activo
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!valid || pending}>
          {pending && <Spinner />}
          Guardar
        </Button>
      </div>
    </form>
  );
}

const toDateInput = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString("en-CA", { timeZone: "America/Guatemala" }) : "";

const isNew = (v: string | null | undefined) => !!v && new Date(v).getTime() > Date.now();

export default function MenuModulesPage() {
  const { list, create, update, remove } = useMenuModules();
  const [view, setView] = useState<View>("active");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<MenuModule | null>(null);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const activeRoots = useMemo(() => all.filter((m) => m.parent_id === null && m.active), [all]);
  const childrenOf = useMemo(() => {
    const map = new Map<number, MenuModule[]>();
    for (const m of all) {
      if (m.parent_id === null) continue;
      map.set(m.parent_id, [...(map.get(m.parent_id) ?? []), m]);
    }
    return map;
  }, [all]);

  const rows = useMemo(() => {
    const visible = (m: MenuModule) => view === "all" || (view === "active" ? m.active : !m.active);
    const out: { module: MenuModule; depth: number }[] = [];
    const roots = all.filter((m) => m.parent_id === null || !all.some((p) => p.id === m.parent_id));
    for (const root of roots) {
      const kids = (childrenOf.get(root.id) ?? []).filter(visible);
      if (visible(root) || kids.length) out.push({ module: root, depth: 0 });
      for (const kid of kids) out.push({ module: kid, depth: 1 });
    }
    return out;
  }, [all, childrenOf, view]);

  const activeChildren = (id: number) => (childrenOf.get(id) ?? []).filter((c) => c.active).length;

  const formInitial = (e: Editing): MenuModuleInput =>
    e.mode === "new"
      ? { name: "", description: "", icon: "", path: "", parent_id: e.parentId, new_until: "" }
      : {
          name: e.module.name,
          description: e.module.description,
          icon: e.module.icon,
          path: e.module.path,
          parent_id: e.module.parent_id,
          active: e.module.active,
          new_until: toDateInput(e.module.new_until),
        };

  const reactivate = (m: MenuModule) =>
    update.mutate(
      { id: m.id, data: { ...formInitial({ mode: "edit", module: m }), active: true } },
      notify("Módulo reactivado"),
    );

  return (
    <>
      <PageHeader
        title="Módulos del menú"
        description="Módulos y submódulos que aparecen en el menú lateral de la app. Quién los ve se define en Tipos de usuario."
        actions={
          <Button onClick={() => setEditing({ mode: "new", parentId: null })}>
            <PlusIcon /> Nuevo módulo
          </Button>
        }
      />

      <Tabs
        value={view}
        onChange={setView}
        items={[
          { value: "active", label: "Activos" },
          { value: "inactive", label: "Eliminados" },
          { value: "all", label: "Todos" },
        ]}
      />

      <Card className="py-0">
        <QueryView query={list} isEmpty={() => rows.length === 0} emptyMessage="No hay módulos en esta vista">
          {() => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead>Ícono</TableHead>
                  <TableHead>Tipos de usuario</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ module: m, depth }) => (
                  <TableRow key={m.id} className={m.active ? undefined : "opacity-60"}>
                    <TableCell>
                      <span className="flex items-center gap-2" style={{ paddingLeft: depth * 20 }}>
                        {depth > 0 && <CornerDownRightIcon className="size-3.5 text-muted-foreground" />}
                        <span className={depth === 0 ? "font-semibold" : "font-medium"}>{m.name}</span>
                        {isNew(m.new_until) && (
                          <Badge variant="info" title={`Hasta ${toDateInput(m.new_until)}`}>
                            <span className="size-1.5 rounded-full bg-blue-500" /> Nuevo
                          </Badge>
                        )}
                        {depth === 0 && activeChildren(m.id) > 0 && (
                          <Badge variant="secondary">{activeChildren(m.id)} submódulos</Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{m.path || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{m.icon || "—"}</TableCell>
                    <TableCell className="tabular-nums">{m.roles_count}</TableCell>
                    <TableCell>
                      <ActiveBadge active={m.active} off="Eliminado" />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {m.active ? (
                          <>
                            {depth === 0 && (
                              <Button variant="ghost" size="sm" onClick={() => setEditing({ mode: "new", parentId: m.id })}>
                                <PlusIcon /> Submódulo
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setEditing({ mode: "edit", module: m })}
                              aria-label="Editar"
                            >
                              <PencilIcon />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(m)} aria-label="Eliminar">
                              <Trash2Icon className="text-red-600" />
                            </Button>
                          </>
                        ) : (
                          <Button variant="ghost" size="sm" disabled={update.isPending} onClick={() => reactivate(m)}>
                            <RotateCcwIcon /> Reactivar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryView>
      </Card>

      {editing && (
        <Dialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          title={
            editing.mode === "edit"
              ? `Editar ${editing.module.name}`
              : editing.parentId
                ? `Nuevo submódulo de ${all.find((m) => m.id === editing.parentId)?.name ?? ""}`
                : "Nuevo módulo"
          }
        >
          <ModuleForm
            initial={formInitial(editing)}
            isEdit={editing.mode === "edit"}
            hasChildren={editing.mode === "edit" && activeChildren(editing.module.id) > 0}
            roots={activeRoots.filter((r) => editing.mode === "new" || r.id !== editing.module.id)}
            pending={create.isPending || update.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(data) =>
              editing.mode === "new"
                ? create.mutate(data, notify("Módulo creado", () => setEditing(null)))
                : update.mutate({ id: editing.module.id, data }, notify("Módulo actualizado", () => setEditing(null)))
            }
          />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          title="Eliminar módulo"
          description={
            activeChildren(deleting.id) > 0
              ? `"${deleting.name}" tiene submódulos activos. Elimínalos o muévelos antes de eliminarlo.`
              : `"${deleting.name}" dejará de aparecer en el menú y se quitará de ${deleting.roles_count} tipo(s) de usuario. Podrás reactivarlo después, pero tendrás que volver a asignarlo.`
          }
          confirmLabel="Eliminar"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting.id, notify("Módulo eliminado", () => setDeleting(null)))}
        />
      )}
    </>
  );
}
