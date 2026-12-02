"use client";

import { notify } from "@/components/common/mutation";
import { Field, PageHeader, Pagination, QueryView } from "@/components/common/page";
import { ActiveBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/common/toaster";
import { errorMessage, formatInterval, formatMoney } from "@/lib/format";
import { usePlans } from "@/src/hooks";
import type { PlanCreateInput } from "@/src/types";
import { PlusIcon, RefreshCwIcon, SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

function CreatePlanDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { create } = usePlans();
  const [form, setForm] = useState<PlanCreateInput>({ code: "", name: "", description: "", is_public: true, sort_order: 0 });
  const valid = form.code.trim() && form.name.trim();

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Nuevo plan" description="Podrás agregar precios, límites y módulos en el detalle.">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          create.mutate(
            { ...form, code: form.code.trim(), name: form.name.trim() },
            notify("Plan creado", (plan) => router.push(`/plans/${plan.id}`)),
          );
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Código">
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="pro" required />
          </Field>
          <Field label="Orden">
            <Input type="number" value={form.sort_order ?? 0} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </Field>
        </div>
        <Field label="Nombre">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Plan Pro" required />
        </Field>
        <Field label="Descripción">
          <Textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.is_public ?? false} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} />
          Plan público (visible para los clientes)
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={!valid || create.isPending}>
            {create.isPending && <Spinner />}
            Crear plan
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default function PlansPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [visibility, setVisibility] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const { list, syncPending } = usePlans({
    search: query || undefined,
    is_public: visibility === "" ? undefined : visibility === "true",
    page,
    page_size: 20,
  });

  return (
    <>
      <PageHeader
        title="Planes"
        description="Catálogo de planes de suscripción y su sincronización con Recurrente."
        actions={
          <>
            <Button
              variant="outline"
              disabled={syncPending.isPending}
              onClick={() =>
                syncPending.mutate(undefined, {
                  onSuccess: (r) =>
                    r.failed
                      ? toast.error(`${r.synced} precios sincronizados, ${r.failed} con error`)
                      : toast.success(`${r.synced} precios sincronizados`),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              {syncPending.isPending ? <Spinner /> : <RefreshCwIcon />}
              Sincronizar pendientes
            </Button>
            <Button onClick={() => setCreating(true)}>
              <PlusIcon /> Nuevo plan
            </Button>
          </>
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
          <Input className="pl-8" placeholder="Buscar por nombre o código" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <NativeSelect
          className="w-40"
          value={visibility}
          onChange={(e) => {
            setPage(1);
            setVisibility(e.target.value as typeof visibility);
          }}
        >
          <option value="">Todos</option>
          <option value="true">Públicos</option>
          <option value="false">Privados</option>
        </NativeSelect>
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No se encontraron planes">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plan</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Precios</TableHead>
                    <TableHead>Visibilidad</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((plan) => {
                    const sellable = plan.prices?.filter((p) => p.is_sellable) ?? [];
                    const syncErrors = plan.prices?.some((p) => p.sync_status === "error");
                    return (
                      <TableRow key={plan.id} data-clickable onClick={() => router.push(`/plans/${plan.id}`)}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{plan.name}</span>
                            <span className="max-w-xs truncate text-xs text-muted-foreground">{plan.description}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{plan.code ?? "—"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1">
                            {sellable.length === 0 && <span className="text-muted-foreground">Sin precios</span>}
                            {sellable.map((p) => (
                              <Badge key={p.id} variant="outline">
                                {formatMoney(p.amount_in_cents, p.currency)} {formatInterval(p.billing_interval, p.billing_interval_count)}
                              </Badge>
                            ))}
                            {syncErrors && <Badge variant="danger">error de sync</Badge>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={plan.is_public ? "info" : "secondary"}>{plan.is_public ? "Público" : "Privado"}</Badge>
                        </TableCell>
                        <TableCell>
                          <ActiveBadge active={plan.status} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Pagination page={res.page} totalPages={res.total_pages} total={res.total} onChange={setPage} />
            </>
          )}
        </QueryView>
      </Card>

      {creating && <CreatePlanDialog onClose={() => setCreating(false)} />}
    </>
  );
}
