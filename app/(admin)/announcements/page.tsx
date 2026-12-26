"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { Field, PageHeader, Pagination, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/format";
import { qk, useAnnouncements, useBusinessTypes, useMenuModules, usePlans, useRoles } from "@/src/hooks";
import { tenantService } from "@/src/service";
import type { Announcement, AnnouncementAudience, AnnouncementInput, AnnouncementKind, AnnouncementState } from "@/src/types";
import { useQuery } from "@tanstack/react-query";
import { MegaphoneIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";

const KINDS: Record<AnnouncementKind, { label: string; color: string }> = {
  promo: { label: "Promoción", color: "#f97316" },
  addon: { label: "Nuevo add-on", color: "#6366f1" },
  update: { label: "Novedad", color: "#0ea5e9" },
  info: { label: "Información", color: "#64748b" },
};

const AUDIENCES: Record<AnnouncementAudience, string> = {
  all: "Todas las empresas",
  plans: "Por plan",
  business_types: "Por tipo de negocio",
  tenants: "Empresas específicas",
};

const toLocalInput = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString("sv-SE", { timeZone: "America/Guatemala" }).slice(0, 16).replace(" ", "T") : "";

const emptyInput = (): AnnouncementInput => ({
  title: "",
  body: "",
  kind: "promo",
  image_url: "",
  cta_label: "",
  cta_path: "",
  cta_url: "",
  audience_type: "all",
  tenant_ids: [],
  business_type_ids: [],
  plan_ids: [],
  role_ids: [],
  starts_at: "",
  ends_at: "",
  priority: 0,
  active: true,
});

const toInput = (a: Announcement): AnnouncementInput => ({
  title: a.title,
  body: a.body,
  kind: a.kind,
  image_url: a.image_url,
  cta_label: a.cta_label,
  cta_path: a.cta_path,
  cta_url: a.cta_url,
  audience_type: a.audience_type,
  tenant_ids: a.tenant_ids,
  business_type_ids: a.business_type_ids,
  plan_ids: a.plan_ids,
  role_ids: a.role_ids,
  starts_at: toLocalInput(a.starts_at),
  ends_at: toLocalInput(a.ends_at),
  priority: a.priority,
  active: a.active,
});

function PickList({
  items,
  value,
  onChange,
  placeholder,
  loading,
}: {
  items: { id: number; name: string }[];
  value: number[];
  onChange: (v: number[]) => void;
  placeholder: string;
  loading?: boolean;
}) {
  const [search, setSearch] = useState("");
  const selected = new Set(value);
  const term = search.trim().toLowerCase();
  const filtered = term ? items.filter((i) => i.name.toLowerCase().includes(term) || String(i.id) === term) : items;
  const toggle = (id: number) => onChange(selected.has(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input placeholder={placeholder} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Badge variant="secondary">{value.length}</Badge>
      </div>
      <div className="max-h-40 overflow-y-auto rounded-lg border">
        {loading ? (
          <div className="p-3">
            <Spinner />
          </div>
        ) : (
          filtered.map((i) => (
            <label key={i.id} className="flex cursor-pointer items-center gap-2 border-b px-3 py-1.5 text-sm last:border-b-0 hover:bg-muted">
              <Checkbox checked={selected.has(i.id)} onChange={() => toggle(i.id)} />
              <span className="flex-1">{i.name}</span>
              <span className="font-mono text-xs text-muted-foreground">#{i.id}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}

function PhonePreview({ value }: { value: AnnouncementInput }) {
  const kind = KINDS[value.kind];
  return (
    <div className="mx-auto w-[300px] rounded-[2rem] border-8 border-slate-900 bg-slate-900 shadow-lg">
      <div className="relative flex h-[560px] items-center justify-center overflow-hidden rounded-[1.5rem] bg-slate-200 p-4">
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative w-full overflow-hidden rounded-2xl bg-white shadow-xl">
          {value.image_url ? (
            <div className="h-32 w-full bg-cover bg-center" style={{ backgroundImage: `url("${value.image_url.replace(/"/g, "")}")` }} />
          ) : (
            <div className="flex h-20 items-center justify-center" style={{ backgroundColor: `${kind.color}1a` }}>
              <MegaphoneIcon className="size-8" style={{ color: kind.color }} />
            </div>
          )}
          <div className="flex flex-col gap-2 p-4">
            <span className="w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold text-white" style={{ backgroundColor: kind.color }}>
              {kind.label}
            </span>
            <p className="text-base font-bold text-slate-900">{value.title || "Título del anuncio"}</p>
            <p className="max-h-40 overflow-hidden text-sm whitespace-pre-line text-slate-600">{value.body || "Mensaje para tus clientes."}</p>
            <div className="mt-2 flex flex-col gap-2">
              {value.cta_label && (
                <div className="rounded-lg bg-indigo-500 py-2 text-center text-sm font-semibold text-white">{value.cta_label}</div>
              )}
              <div className="py-1 text-center text-sm text-slate-500">Ahora no</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnnouncementDialog({ editing, onClose }: { editing: Announcement | null; onClose: () => void }) {
  const { create, update } = useAnnouncements();
  const [form, setForm] = useState<AnnouncementInput>(editing ? toInput(editing) : emptyInput);
  const [ctaType, setCtaType] = useState<"none" | "path" | "url">(editing?.cta_url ? "url" : editing?.cta_path ? "path" : "none");
  const set = <K extends keyof AnnouncementInput>(k: K, v: AnnouncementInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const tenants = useQuery({ queryKey: qk.tenants.list(), queryFn: tenantService.list, enabled: form.audience_type === "tenants" });
  const businessTypes = useBusinessTypes();
  const plans = usePlans({ page_size: 100 });
  const roles = useRoles();
  const modules = useMenuModules();

  const paths = useMemo(
    () => (modules.list.data ?? []).filter((m) => m.active && m.path).map((m) => ({ path: m.path, name: m.name })),
    [modules.list.data],
  );

  const payload: AnnouncementInput = {
    ...form,
    cta_label: ctaType === "none" ? "" : form.cta_label,
    cta_path: ctaType === "path" ? form.cta_path : "",
    cta_url: ctaType === "url" ? form.cta_url : "",
  };
  const pending = create.isPending || update.isPending;
  const valid = form.title.trim() && form.body.trim() && (ctaType === "none" || (form.cta_label.trim() && (payload.cta_path || payload.cta_url)));

  const submit = () => {
    if (editing) update.mutate({ id: editing.id, data: payload }, notify("Anuncio actualizado", onClose));
    else create.mutate(payload, notify("Anuncio creado", onClose));
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? "Editar anuncio" : "Nuevo anuncio"}
      description="Se muestra como un modal al abrir la app, una sola vez por usuario."
      className="max-w-5xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={!valid || pending} onClick={submit}>
            {pending && <Spinner />}
            {editing ? "Guardar" : "Crear anuncio"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 overflow-y-auto lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px]">
            <Field label="Título *">
              <Input value={form.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field label="Tipo">
              <NativeSelect value={form.kind} onChange={(e) => set("kind", e.target.value as AnnouncementKind)}>
                {(Object.keys(KINDS) as AnnouncementKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KINDS[k].label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field label="Mensaje *">
            <Textarea rows={4} value={form.body} maxLength={2000} onChange={(e) => set("body", e.target.value)} />
          </Field>
          <Field label="Imagen (URL)" hint="Opcional. Se recomienda 1200×600.">
            <Input value={form.image_url} placeholder="https://" onChange={(e) => set("image_url", e.target.value)} />
          </Field>

          <Field label="Botón">
            <Tabs
              value={ctaType}
              onChange={setCtaType}
              items={[
                { value: "none", label: "Sin botón" },
                { value: "path", label: "Abrir sección de la app" },
                { value: "url", label: "Abrir enlace" },
              ]}
            />
          </Field>
          {ctaType !== "none" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Texto del botón *">
                <Input value={form.cta_label} maxLength={40} placeholder="Ver add-on" onChange={(e) => set("cta_label", e.target.value)} />
              </Field>
              {ctaType === "path" ? (
                <Field label="Sección *">
                  <NativeSelect value={form.cta_path} onChange={(e) => set("cta_path", e.target.value)}>
                    <option value="">Selecciona…</option>
                    {paths.map((p) => (
                      <option key={p.path} value={p.path}>
                        {p.name} ({p.path})
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : (
                <Field label="Enlace *">
                  <Input value={form.cta_url} placeholder="https://" onChange={(e) => set("cta_url", e.target.value)} />
                </Field>
              )}
            </div>
          )}

          <Field label="Audiencia">
            <Tabs
              value={form.audience_type}
              onChange={(v) => set("audience_type", v)}
              items={(Object.keys(AUDIENCES) as AnnouncementAudience[]).map((a) => ({ value: a, label: AUDIENCES[a] }))}
            />
          </Field>
          {form.audience_type === "tenants" && (
            <PickList
              placeholder="Buscar empresa"
              loading={tenants.isPending}
              items={(tenants.data ?? []).filter((t) => t.status)}
              value={form.tenant_ids}
              onChange={(v) => set("tenant_ids", v)}
            />
          )}
          {form.audience_type === "business_types" && (
            <PickList
              placeholder="Buscar tipo de negocio"
              loading={businessTypes.list.isPending}
              items={businessTypes.list.data ?? []}
              value={form.business_type_ids}
              onChange={(v) => set("business_type_ids", v)}
            />
          )}
          {form.audience_type === "plans" && (
            <PickList
              placeholder="Buscar plan"
              loading={plans.list.isPending}
              items={plans.list.data?.data ?? []}
              value={form.plan_ids}
              onChange={(v) => set("plan_ids", v)}
            />
          )}
          <Field label="Tipos de usuario" hint="Sin selección = todos los usuarios.">
            <PickList
              placeholder="Buscar tipo de usuario"
              loading={roles.list.isPending}
              items={(roles.list.data ?? []).filter((r) => r.active)}
              value={form.role_ids}
              onChange={(v) => set("role_ids", v)}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Desde" hint="Vacío = ahora.">
              <Input type="datetime-local" value={form.starts_at} onChange={(e) => set("starts_at", e.target.value)} />
            </Field>
            <Field label="Hasta" hint="Vacío = sin fin.">
              <Input type="datetime-local" value={form.ends_at} onChange={(e) => set("ends_at", e.target.value)} />
            </Field>
            <Field label="Prioridad" hint="0 a 100. Mayor se muestra primero.">
              <Input type="number" min={0} max={100} value={form.priority} onChange={(e) => set("priority", Number(e.target.value) || 0)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={form.active} onChange={(e) => set("active", e.target.checked)} />
            Publicado
          </label>
        </div>

        <div className="flex flex-col gap-2 lg:sticky lg:top-0 lg:self-start">
          <span className="text-sm font-medium">Vista previa en la app</span>
          <PhonePreview value={payload} />
        </div>
      </div>
    </Dialog>
  );
}

type StateTab = "" | AnnouncementState;

export default function AnnouncementsPage() {
  const [state, setState] = useState<StateTab>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Announcement | "new" | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);
  const { list, remove } = useAnnouncements({ state: state || undefined, search: search || undefined, page, page_size: 20 });

  return (
    <>
      <PageHeader
        title="Anuncios en la app"
        description="Promociones, nuevos add-ons e información que se muestran como modal al abrir la app."
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon /> Nuevo anuncio
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <Input className="w-64" placeholder="Buscar por título o mensaje" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>
        <Tabs
          value={state}
          onChange={(v) => {
            setPage(1);
            setState(v);
          }}
          items={[
            { value: "", label: "Todos" },
            { value: "live", label: "Publicados" },
            { value: "scheduled", label: "Programados" },
            { value: "expired", label: "Finalizados" },
            { value: "inactive", label: "Pausados" },
          ]}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No hay anuncios">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Anuncio</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Audiencia</TableHead>
                    <TableHead>Vigencia</TableHead>
                    <TableHead className="text-right">Vistas</TableHead>
                    <TableHead className="text-right">Clics</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="max-w-xs">
                        <div className="truncate font-medium">{a.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{a.body}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{KINDS[a.kind]?.label ?? a.kind}</Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="announcement" value={a.state} />
                      </TableCell>
                      <TableCell className="text-sm">{AUDIENCES[a.audience_type]}</TableCell>
                      <TableCell className="text-xs">
                        <div>{formatDateTime(a.starts_at)}</div>
                        <div className="text-muted-foreground">{a.ends_at ? `hasta ${formatDateTime(a.ends_at)}` : "sin fin"}</div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{a.views_count}</TableCell>
                      <TableCell className="text-right tabular-nums">{a.clicks_count}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" aria-label="Editar" onClick={() => setEditing(a)}>
                            <PencilIcon />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label="Eliminar" onClick={() => setDeleting(a)}>
                            <Trash2Icon />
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

      {editing && <AnnouncementDialog editing={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Eliminar anuncio"
        description={deleting ? `"${deleting.title}" dejará de mostrarse en la app.` : undefined}
        confirmLabel="Eliminar"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, notify("Anuncio eliminado", () => setDeleting(null)))}
      />
    </>
  );
}
