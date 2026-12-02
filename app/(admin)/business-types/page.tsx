"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, LoadingRows, PageHeader, QueryView } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useBusinessTypeModules, useBusinessTypes, useModuleCatalog } from "@/src/hooks";
import type { BusinessType, BusinessTypeInput } from "@/src/types";
import { BlocksIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

const empty: BusinessTypeInput = { code: "", name: "", description: "", icon: "", sort_order: 0 };

function BusinessTypeForm({
  initial,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: BusinessTypeInput;
  pending: boolean;
  onSubmit: (data: BusinessTypeInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof BusinessTypeInput>(k: K, v: BusinessTypeInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.code.trim() && form.name.trim();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit({ ...form, code: form.code.trim(), name: form.name.trim() });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Código">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="restaurant" required />
        </Field>
        <Field label="Orden">
          <Input type="number" value={form.sort_order ?? 0} onChange={(e) => set("sort_order", Number(e.target.value))} />
        </Field>
      </div>
      <Field label="Nombre">
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Restaurante" required />
      </Field>
      <Field label="Ícono" hint="Nombre del ícono usado en la app">
        <Input value={form.icon ?? ""} onChange={(e) => set("icon", e.target.value)} placeholder="utensils" />
      </Field>
      <Field label="Descripción">
        <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
      </Field>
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

function ModulesDialog({ businessType, onClose }: { businessType: BusinessType; onClose: () => void }) {
  const { setModules } = useBusinessTypes();
  const catalog = useModuleCatalog();
  const assigned = useBusinessTypeModules(businessType.id);
  const [selected, setSelected] = useState<Map<number, boolean> | null>(null);

  // Inicializa la selección una vez que cargan los módulos asignados.
  const current =
    selected ?? (assigned.data ? new Map(assigned.data.map((m) => [m.module_id, m.is_recommended])) : null);

  const toggle = (id: number) => {
    const next = new Map(current ?? []);
    if (next.has(id)) next.delete(id);
    else next.set(id, false);
    setSelected(next);
  };
  const toggleRecommended = (id: number) => {
    const next = new Map(current ?? []);
    next.set(id, !next.get(id));
    setSelected(next);
  };

  const save = () =>
    setModules.mutate(
      {
        id: businessType.id,
        modules: [...(current ?? new Map()).entries()].map(([module_id, is_recommended]) => ({ module_id, is_recommended })),
      },
      notify("Módulos actualizados", onClose),
    );

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Módulos de ${businessType.name}`}
      description="Selecciona los módulos disponibles y marca los recomendados."
      className="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={!current || setModules.isPending}>
            {setModules.isPending && <Spinner />}
            Guardar
          </Button>
        </>
      }
    >
      {catalog.isPending || assigned.isPending ? (
        <LoadingRows />
      ) : (
        <QueryView query={catalog} isEmpty={(d) => d.length === 0} emptyMessage="No hay módulos en el catálogo">
          {(modules) => (
            <ul className="flex flex-col divide-y rounded-lg border">
              {modules.map((m) => {
                const checked = current?.has(m.id) ?? false;
                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <label className="flex flex-1 cursor-pointer items-center gap-3">
                      <Checkbox checked={checked} onChange={() => toggle(m.id)} />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">
                          {m.parent_id ? "↳ " : ""}
                          {m.name}
                        </span>
                        <span className="text-xs text-muted-foreground">{m.path}</span>
                      </span>
                    </label>
                    {checked && (
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Checkbox checked={current?.get(m.id) ?? false} onChange={() => toggleRecommended(m.id)} />
                        Recomendado
                      </label>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </QueryView>
      )}
    </Dialog>
  );
}

export default function BusinessTypesPage() {
  const { list, create, update, remove } = useBusinessTypes();
  const [editing, setEditing] = useState<BusinessType | "new" | null>(null);
  const [deleting, setDeleting] = useState<BusinessType | null>(null);
  const [modulesFor, setModulesFor] = useState<BusinessType | null>(null);

  return (
    <>
      <PageHeader
        title="Tipos de negocio"
        description="Categorías de negocio y los módulos que se habilitan para cada una."
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon /> Nuevo tipo
          </Button>
        }
      />

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => d.length === 0} emptyMessage="Aún no hay tipos de negocio">
          {(items) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Orden</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...items]
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((bt) => (
                    <TableRow key={bt.id}>
                      <TableCell className="tabular-nums">{bt.sort_order}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">{bt.code}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{bt.name}</TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">{bt.description || "—"}</TableCell>
                      <TableCell>
                        <ActiveBadge active={bt.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setModulesFor(bt)}>
                            <BlocksIcon /> Módulos
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setEditing(bt)} aria-label="Editar">
                            <PencilIcon />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(bt)} aria-label="Eliminar">
                            <Trash2Icon className="text-red-600" />
                          </Button>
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
          title={editing === "new" ? "Nuevo tipo de negocio" : `Editar ${editing.name}`}
        >
          <BusinessTypeForm
            initial={
              editing === "new"
                ? empty
                : {
                    code: editing.code,
                    name: editing.name,
                    description: editing.description,
                    icon: editing.icon,
                    sort_order: editing.sort_order,
                  }
            }
            pending={create.isPending || update.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(data) =>
              editing === "new"
                ? create.mutate(data, notify("Tipo de negocio creado", () => setEditing(null)))
                : update.mutate({ id: editing.id, data }, notify("Tipo de negocio actualizado", () => setEditing(null)))
            }
          />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          title="Eliminar tipo de negocio"
          description={`Se eliminará "${deleting.name}". Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting.id, notify("Tipo de negocio eliminado", () => setDeleting(null)))}
        />
      )}

      {modulesFor && <ModulesDialog businessType={modulesFor} onClose={() => setModulesFor(null)} />}
    </>
  );
}
