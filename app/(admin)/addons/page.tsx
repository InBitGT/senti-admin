"use client";

import { PriceForm } from "@/components/backoffice/price-form";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, Pagination, QueryView } from "@/components/common/page";
import { ActiveBadge, StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatInterval, formatMoney } from "@/lib/format";
import { useAddon, useAddons, useModuleCatalog } from "@/src/hooks";
import type { Addon, AddonCreateInput, AddonKind, LimitKey } from "@/src/types";
import { ArchiveIcon, PencilIcon, PlusIcon, RefreshCwIcon, SearchIcon, TagIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

const LIMIT_LABEL: Record<LimitKey, string> = { users: "Usuarios", branches: "Sucursales", warehouses: "Bodegas" };

function AddonFormDialog({ addon, onClose }: { addon?: Addon; onClose: () => void }) {
  const { create, update } = useAddons();
  const modules = useModuleCatalog();
  const isEdit = !!addon;
  const [form, setForm] = useState<AddonCreateInput>({
    addon_kind: addon?.addon_kind ?? "module",
    module_id: addon?.module_id ?? undefined,
    limit_key: addon?.limit_key ?? undefined,
    unit_size: addon?.unit_size ?? 1,
    name: addon?.name ?? "",
    description: addon?.description ?? "",
    sort_order: addon?.sort_order ?? 0,
  });
  const valid =
    form.name.trim() &&
    (isEdit || (form.addon_kind === "module" ? !!form.module_id : !!form.limit_key && (form.unit_size ?? 0) >= 1));
  const pending = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    if (addon) {
      update.mutate(
        {
          id: addon.id,
          data: { name: form.name.trim(), description: form.description, sort_order: form.sort_order, unit_size: form.unit_size },
        },
        notify("Add-on actualizado", onClose),
      );
    } else {
      const data: AddonCreateInput = { ...form, name: form.name.trim() };
      if (data.addon_kind === "module") {
        delete data.limit_key;
        delete data.unit_size;
      } else delete data.module_id;
      create.mutate(data, notify("Add-on creado", onClose));
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={isEdit ? `Editar ${addon.name}` : "Nuevo add-on"}>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field label="Tipo">
          <NativeSelect
            disabled={isEdit}
            value={form.addon_kind}
            onChange={(e) => setForm({ ...form, addon_kind: e.target.value as AddonKind })}
          >
            <option value="module">Módulo (habilita un módulo extra)</option>
            <option value="capacity">Capacidad (amplía un límite)</option>
          </NativeSelect>
        </Field>
        {form.addon_kind === "module" ? (
          <Field label="Módulo">
            <NativeSelect
              disabled={isEdit || modules.isPending}
              value={form.module_id ?? ""}
              onChange={(e) => setForm({ ...form, module_id: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Selecciona un módulo</option>
              {modules.data?.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </NativeSelect>
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Límite">
              <NativeSelect
                disabled={isEdit}
                value={form.limit_key ?? ""}
                onChange={(e) => setForm({ ...form, limit_key: (e.target.value || undefined) as LimitKey | undefined })}
              >
                <option value="">Selecciona</option>
                {Object.entries(LIMIT_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Unidades por compra">
              <Input type="number" min={1} value={form.unit_size} onChange={(e) => setForm({ ...form, unit_size: Number(e.target.value) })} />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="Nombre" className="col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="Orden">
            <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </Field>
        </div>
        <Field label="Descripción">
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={!valid || pending}>
            {pending && <Spinner />}
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function AddonPricesDialog({ addonId, onClose }: { addonId: number; onClose: () => void }) {
  const addon = useAddon(addonId);
  const { addPrice, syncPrice, archivePrice } = useAddons();
  const [adding, setAdding] = useState(false);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={`Precios · ${addon.data?.name ?? ""}`} className="max-w-2xl">
      {adding ? (
        <PriceForm
          pending={addPrice.isPending}
          onCancel={() => setAdding(false)}
          onSubmit={(data) =>
            addPrice.mutate(
              { id: addonId, data: { amount_in_cents: data.amount_in_cents, currency: "USD", billing_interval: data.billing_interval, billing_interval_count: data.billing_interval_count } },
              notify("Precio agregado", () => {
                setAdding(false);
                addon.refetch();
              }),
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setAdding(true)}>
              <PlusIcon /> Agregar precio
            </Button>
          </div>
          <QueryView query={addon} isEmpty={(a) => !a.prices?.length} emptyMessage="Sin precios">
            {(a) => (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Monto</TableHead>
                      <TableHead>Sincronización</TableHead>
                      <TableHead>Venta</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {a.prices!.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          {formatMoney(p.amount_in_cents, p.currency)}{" "}
                          <span className="text-muted-foreground">{formatInterval(p.billing_interval, p.billing_interval_count)}</span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="sync" value={p.sync_status} />
                          {p.sync_error && <p className="max-w-48 truncate text-xs text-red-600" title={p.sync_error}>{p.sync_error}</p>}
                        </TableCell>
                        <TableCell><ActiveBadge active={p.is_sellable} on="En venta" off="Archivado" /></TableCell>
                        <TableCell>
                          {p.is_sellable && (
                            <div className="flex justify-end gap-1">
                              {p.sync_status !== "synced" && (
                                <Button variant="ghost" size="icon-sm" title="Sincronizar" disabled={syncPrice.isPending}
                                  onClick={() => syncPrice.mutate(p.id, notify("Precio sincronizado", () => addon.refetch()))}>
                                  <RefreshCwIcon />
                                </Button>
                              )}
                              <Button variant="ghost" size="icon-sm" title="Archivar" disabled={archivePrice.isPending}
                                onClick={() => archivePrice.mutate(p.id, notify("Precio archivado", () => addon.refetch()))}>
                                <ArchiveIcon />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </QueryView>
        </div>
      )}
    </Dialog>
  );
}

export default function AddonsPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<AddonKind | "">("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Addon | "new" | null>(null);
  const [deleting, setDeleting] = useState<Addon | null>(null);
  const [pricesFor, setPricesFor] = useState<number | null>(null);
  const { list, remove } = useAddons({ search: query || undefined, addon_kind: kind || undefined, page, page_size: 20 });

  return (
    <>
      <PageHeader
        title="Add-ons"
        description="Módulos extra y ampliaciones de capacidad que se venden sobre un plan."
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon /> Nuevo add-on
          </Button>
        }
      />

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <div className="relative w-full max-w-xs">
          <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-8" placeholder="Buscar add-on" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <NativeSelect className="w-40" value={kind} onChange={(e) => { setPage(1); setKind(e.target.value as AddonKind | ""); }}>
          <option value="">Todos los tipos</option>
          <option value="module">Módulo</option>
          <option value="capacity">Capacidad</option>
        </NativeSelect>
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se encontraron add-ons">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Detalle</TableHead>
                    <TableHead>Precios</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{a.name}</span>
                          <span className="max-w-xs truncate text-xs text-muted-foreground">{a.description}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={a.addon_kind === "module" ? "info" : "secondary"}>
                          {a.addon_kind === "module" ? "Módulo" : "Capacidad"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {a.addon_kind === "capacity" && a.limit_key
                          ? `+${a.unit_size} ${LIMIT_LABEL[a.limit_key].toLowerCase()}`
                          : a.module_id ? `Módulo #${a.module_id}` : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(a.prices ?? []).filter((p) => p.is_sellable).map((p) => (
                            <Badge key={p.id} variant="outline">
                              {formatMoney(p.amount_in_cents, p.currency)} {formatInterval(p.billing_interval, p.billing_interval_count)}
                            </Badge>
                          ))}
                          {!a.prices?.some((p) => p.is_sellable) && <span className="text-muted-foreground">—</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setPricesFor(a.id)}>
                            <TagIcon /> Precios
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label="Editar" onClick={() => setEditing(a)}>
                            <PencilIcon />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label="Eliminar" onClick={() => setDeleting(a)}>
                            <Trash2Icon className="text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={res.page} totalPages={res.total_pages} total={res.total} onChange={setPage} />
            </>
          )}
        </QueryView>
      </Card>

      {editing && <AddonFormDialog addon={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {pricesFor && <AddonPricesDialog addonId={pricesFor} onClose={() => setPricesFor(null)} />}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          title="Eliminar add-on"
          description={`Se eliminará "${deleting.name}".`}
          confirmLabel="Eliminar"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting.id, notify("Add-on eliminado", () => setDeleting(null)))}
        />
      )}
    </>
  );
}
