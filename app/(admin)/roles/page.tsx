"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, QueryView } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { useRoles } from "@/src/hooks";
import type { Role, RoleInput } from "@/src/types";
import { KeyRoundIcon, PencilIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

function RoleForm({
  initial,
  isEdit,
  lockActive,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: RoleInput;
  isEdit: boolean;
  lockActive: boolean;
  pending: boolean;
  onSubmit: (data: RoleInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const valid = form.name.trim().length > 0;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit({ ...form, name: form.name.trim(), description: form.description.trim() });
      }}
    >
      <Field label="Nombre">
        <Input
          value={form.name}
          maxLength={50}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Mesero"
          required
        />
      </Field>
      <Field label="Descripción">
        <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      {isEdit && (
        <Field label="Estado" hint={lockActive ? "Tiene usuarios asignados; no se puede desactivar." : undefined}>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.active ?? true}
              disabled={lockActive}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Activo
          </label>
        </Field>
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

export default function RolesPage() {
  const { list, create, update, remove } = useRoles();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  return (
    <>
      <PageHeader
        title="Tipos de usuario"
        description="Roles que se asignan a los usuarios de cada empresa y los módulos del menú que pueden ver."
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon /> Nuevo tipo
          </Button>
        }
      />

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => d.length === 0} emptyMessage="Aún no hay tipos de usuario">
          {(roles) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Usuarios</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Creado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((r) => (
                  <TableRow key={r.id} className={r.active ? undefined : "opacity-60"}>
                    <TableCell className="font-mono text-xs">#{r.id}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">{r.description || "—"}</TableCell>
                    <TableCell className="tabular-nums">{r.users_count}</TableCell>
                    <TableCell>
                      <ActiveBadge active={r.active} />
                    </TableCell>
                    <TableCell>{r.created_at ? formatDate(r.created_at) : "—"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {r.active ? (
                          <>
                            <Link href={`/roles/${r.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                              <KeyRoundIcon /> Accesos
                            </Link>
                            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(r)} aria-label="Editar">
                              <PencilIcon />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleting(r)}
                              aria-label="Eliminar"
                              disabled={r.users_count > 0}
                              title={r.users_count > 0 ? "Tiene usuarios asignados" : undefined}
                            >
                              <Trash2Icon className="text-red-600" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={update.isPending}
                            onClick={() =>
                              update.mutate(
                                { id: r.id, data: { name: r.name, description: r.description, active: true } },
                                notify("Tipo de usuario reactivado"),
                              )
                            }
                          >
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
          title={editing === "new" ? "Nuevo tipo de usuario" : `Editar ${editing.name}`}
        >
          <RoleForm
            initial={
              editing === "new"
                ? { name: "", description: "" }
                : { name: editing.name, description: editing.description, active: editing.active }
            }
            isEdit={editing !== "new"}
            lockActive={editing !== "new" && editing.users_count > 0}
            pending={create.isPending || update.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(data) =>
              editing === "new"
                ? create.mutate(data, notify("Tipo de usuario creado", () => setEditing(null)))
                : update.mutate({ id: editing.id, data }, notify("Tipo de usuario actualizado", () => setEditing(null)))
            }
          />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          title="Eliminar tipo de usuario"
          description={`Se eliminará "${deleting.name}" y se le quitarán todos sus accesos al menú.`}
          confirmLabel="Eliminar"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting.id, notify("Tipo de usuario eliminado", () => setDeleting(null)))}
        />
      )}
    </>
  );
}
