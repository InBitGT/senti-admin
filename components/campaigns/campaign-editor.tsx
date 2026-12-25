"use client";

import { StatusChips } from "@/components/common/filters";
import { Field } from "@/components/common/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { errorMessage } from "@/lib/format";
import { qk, useCampaignTools, usePlans } from "@/src/hooks";
import { tenantService } from "@/src/service";
import type { AudiencePreview, CampaignBlock, CampaignBlockType, CampaignInput } from "@/src/types";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type FieldSpec = { key: string; label: string; required?: boolean; multiline?: boolean; options?: string[]; placeholder?: string };

const BLOCKS: Record<CampaignBlockType, { label: string; fields: FieldSpec[]; rows?: boolean }> = {
  heading: {
    label: "Título",
    fields: [
      { key: "eyebrow", label: "Antetítulo" },
      { key: "title", label: "Título", required: true },
      { key: "subtitle", label: "Subtítulo" },
    ],
  },
  text: {
    label: "Texto",
    fields: [
      { key: "text", label: "Texto", required: true, multiline: true, placeholder: "Hola {{nombre}}, ..." },
      { key: "align", label: "Alineación", options: ["", "left", "center"] },
    ],
  },
  box: {
    label: "Recuadro",
    fields: [
      { key: "label", label: "Etiqueta" },
      { key: "text", label: "Texto", required: true, multiline: true },
      { key: "icon", label: "Ícono", options: [] },
    ],
  },
  button: {
    label: "Botón",
    fields: [
      { key: "label", label: "Texto del botón", required: true },
      { key: "url", label: "Enlace", required: true, placeholder: "https://" },
      { key: "style", label: "Estilo", options: ["primary", "outline"] },
    ],
  },
  details: { label: "Tabla de datos", fields: [{ key: "title", label: "Título" }], rows: true },
  divider: { label: "Separador", fields: [] },
  spacer: { label: "Espacio", fields: [{ key: "size", label: "Tamaño", options: ["sm", "md", "lg"] }] },
};

const OPTION_LABELS: Record<string, string> = {
  "": "Por defecto",
  left: "Izquierda",
  center: "Centro",
  primary: "Principal",
  outline: "Contorno",
  sm: "Pequeño",
  md: "Mediano",
  lg: "Grande",
};

export const emptyCampaign = (): CampaignInput => ({
  name: "",
  subject: "",
  preheader: "",
  from_name: "",
  reply_to: "",
  blocks: [
    { type: "heading", fields: { title: "" } },
    { type: "text", fields: { text: "Hola {{nombre}},\n\n" } },
  ],
  audience: { type: "all", recipients: "owner" },
});

const isComplete = (b: CampaignBlock) => {
  const spec = BLOCKS[b.type];
  if (!spec) return false;
  if (spec.fields.some((f) => f.required && !b.fields[f.key]?.trim())) return false;
  if (b.type === "button" && !/^https?:\/\/\S+\.\S+/.test(b.fields.url ?? "")) return false;
  if (spec.rows && !(b.rows ?? []).some((r) => r.every((c) => c.trim()))) return false;
  return true;
};

const previewBlocks = (blocks: CampaignBlock[]) =>
  blocks
    .filter(isComplete)
    .map((b) => (BLOCKS[b.type].rows ? { ...b, rows: (b.rows ?? []).filter((r) => r.every((c) => c.trim())) } : b));

const newBlock = (type: CampaignBlockType): CampaignBlock => ({
  type,
  fields: type === "button" ? { style: "primary" } : type === "spacer" ? { size: "md" } : {},
  rows: type === "details" ? [["", ""]] : undefined,
});

function BlockEditor({
  block,
  icons,
  onChange,
}: {
  block: CampaignBlock;
  icons: string[];
  onChange: (b: CampaignBlock) => void;
}) {
  const spec = BLOCKS[block.type];
  const setField = (key: string, value: string) => {
    const fields = { ...block.fields };
    if (value) fields[key] = value;
    else delete fields[key];
    onChange({ ...block, fields });
  };
  const rows = block.rows ?? [];
  const setRows = (next: string[][]) => onChange({ ...block, rows: next });

  return (
    <div className="flex flex-col gap-3">
      {spec.fields.map((f) => {
        const value = block.fields[f.key] ?? "";
        const label = f.required ? `${f.label} *` : f.label;
        if (f.options) {
          const options = f.key === "icon" ? ["", ...icons] : f.options;
          return (
            <Field key={f.key} label={label}>
              <NativeSelect value={value} onChange={(e) => setField(f.key, e.target.value)}>
                {options.map((o) => (
                  <option key={o} value={o}>
                    {f.key === "icon" ? o || "Sin ícono" : OPTION_LABELS[o] ?? o}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          );
        }
        return (
          <Field key={f.key} label={label}>
            {f.multiline ? (
              <Textarea rows={4} value={value} placeholder={f.placeholder} onChange={(e) => setField(f.key, e.target.value)} />
            ) : (
              <Input value={value} placeholder={f.placeholder} onChange={(e) => setField(f.key, e.target.value)} />
            )}
          </Field>
        );
      })}
      {spec.rows && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Filas</span>
          {rows.map((row, i) => (
            <div key={i} className="flex gap-2">
              {[0, 1].map((c) => (
                <Input
                  key={c}
                  placeholder={c === 0 ? "Concepto" : "Valor"}
                  value={row[c] ?? ""}
                  onChange={(e) => setRows(rows.map((r, ri) => (ri === i ? r.map((cell, ci) => (ci === c ? e.target.value : cell)) : r)))}
                />
              ))}
              <Button type="button" variant="ghost" size="icon" aria-label="Quitar fila" onClick={() => setRows(rows.filter((_, ri) => ri !== i))}>
                <Trash2Icon />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setRows([...rows, ["", ""]])}>
            <PlusIcon /> Fila
          </Button>
        </div>
      )}
    </div>
  );
}

function AudienceEditor({ value, onChange }: { value: CampaignInput["audience"]; onChange: (a: CampaignInput["audience"]) => void }) {
  const tenants = useQuery({ queryKey: qk.tenants.list(), queryFn: tenantService.list });
  const plans = usePlans({ page_size: 100 });
  const { audience } = useCampaignTools();
  const [result, setResult] = useState<AudiencePreview | null>(null);
  const [search, setSearch] = useState("");

  const selected = useMemo(() => new Set(value.tenant_ids ?? []), [value.tenant_ids]);
  const activeTenants = useMemo(() => (tenants.data ?? []).filter((t) => t.status), [tenants.data]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? activeTenants.filter((t) => t.name.toLowerCase().includes(term) || String(t.id) === term) : activeTenants;
  }, [activeTenants, search]);

  const update = (a: CampaignInput["audience"]) => {
    setResult(null);
    onChange(a);
  };
  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update({ ...value, tenant_ids: [...next] });
  };

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={value.type}
        onChange={(type) => update({ ...value, type })}
        items={[
          { value: "all", label: "Todas las empresas" },
          { value: "subscription", label: "Por suscripción" },
          { value: "tenants", label: "Empresas específicas" },
        ]}
      />

      {value.type === "subscription" && (
        <div className="flex flex-col gap-3">
          <StatusChips
            kind="subscription"
            label="Estado"
            value={value.subscription_status ?? []}
            onChange={(subscription_status) => update({ ...value, subscription_status })}
          />
          <Field label="Plan">
            <NativeSelect
              value={value.plan_id ?? ""}
              onChange={(e) => update({ ...value, plan_id: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Cualquier plan</option>
              {(plans.list.data?.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      )}

      {value.type === "tenants" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Input placeholder="Buscar empresa o ID" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Badge variant="secondary">{selected.size} seleccionadas</Badge>
          </div>
          <div className="max-h-56 overflow-y-auto rounded-lg border">
            {tenants.isPending ? (
              <div className="p-3">
                <Spinner />
              </div>
            ) : (
              filtered.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 border-b px-3 py-1.5 text-sm last:border-b-0 hover:bg-muted">
                  <Checkbox checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
                  <span className="flex-1">{t.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">#{t.id}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}

      <Field label="Destinatarios por empresa" hint="Sin dueño asignado se usa el correo de la empresa.">
        <NativeSelect value={value.recipients} onChange={(e) => update({ ...value, recipients: e.target.value as "owner" | "members" })}>
          <option value="owner">Solo el dueño</option>
          <option value="members">Todos los usuarios activos</option>
        </NativeSelect>
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={audience.isPending}
          onClick={() => audience.mutate(value, { onSuccess: setResult, onError: () => setResult(null) })}
        >
          {audience.isPending ? <Spinner /> : <UsersIcon />}
          Calcular audiencia
        </Button>
        {audience.isError && <span className="text-sm text-red-600">{errorMessage(audience.error)}</span>}
        {result && (
          <span className="text-sm">
            <b>{result.total}</b> correos en <b>{result.tenants}</b> empresas
          </span>
        )}
      </div>
      {result && result.sample.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-lg border p-3 text-xs text-muted-foreground">
          {result.sample.map((r) => (
            <li key={r.email}>
              {r.email} · {r.tenant_name}
            </li>
          ))}
          {result.total > result.sample.length && <li>y {result.total - result.sample.length} más…</li>}
        </ul>
      )}
    </div>
  );
}

export function EmailPreviewFrame({ html, loading }: { html: string; loading?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-lg border bg-muted">
      {html ? (
        <>
          {loading && (
            <div className="absolute top-2 right-2 rounded-full bg-background/80 p-1.5 shadow-xs">
              <Spinner />
            </div>
          )}
          <iframe title="Vista previa" sandbox="" srcDoc={html} className="h-[640px] w-full bg-white" />
        </>
      ) : loading ? (
        <div className="flex h-[640px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          Generando vista previa…
        </div>
      ) : (
        <div className="p-4 text-sm text-muted-foreground">Agrega contenido para ver la vista previa.</div>
      )}
    </div>
  );
}

export function useEmailPreview(subject: string, preheader: string, blocks: CampaignBlock[]) {
  const { preview } = useCampaignTools();
  const { mutate } = preview;
  const [html, setHtml] = useState("");
  const [icons, setIcons] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const payload = useMemo(() => JSON.stringify({ subject, preheader, blocks: previewBlocks(blocks) }), [subject, preheader, blocks]);

  useEffect(() => {
    const t = setTimeout(() => {
      mutate(JSON.parse(payload), {
        onSuccess: (res) => {
          setHtml(res.html);
          setIcons(res.icons ?? []);
          setFailed(false);
          setLoaded(true);
        },
        onError: () => setFailed(true),
      });
    }, 600);
    return () => clearTimeout(t);
  }, [payload, mutate]);

  return { html, icons, loading: preview.isPending || failed || !loaded };
}

export function CampaignEditor({ value, onChange }: { value: CampaignInput; onChange: (v: CampaignInput) => void }) {
  const { html, icons, loading } = useEmailPreview(value.subject, value.preheader, value.blocks);
  const [adding, setAdding] = useState<CampaignBlockType>("text");
  const set = <K extends keyof CampaignInput>(key: K, v: CampaignInput[K]) => onChange({ ...value, [key]: v });
  const setBlocks = (blocks: CampaignBlock[]) => set("blocks", blocks);
  const move = (i: number, d: number) => {
    const next = [...value.blocks];
    const [b] = next.splice(i, 1);
    next.splice(i + d, 0, b);
    setBlocks(next);
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Datos del correo</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Field label="Nombre interno *" hint="Solo se ve en el backoffice.">
              <Input value={value.name} maxLength={150} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Asunto *" hint="Puedes usar {{nombre}} y {{empresa}}.">
              <Input value={value.subject} maxLength={200} onChange={(e) => set("subject", e.target.value)} />
            </Field>
            <Field label="Preheader" hint="Texto que se ve en la bandeja antes de abrir el correo.">
              <Input value={value.preheader} maxLength={200} onChange={(e) => set("preheader", e.target.value)} />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Remitente" hint="Vacío = remitente por defecto.">
                <Input value={value.from_name} maxLength={100} onChange={(e) => set("from_name", e.target.value)} />
              </Field>
              <Field label="Responder a" hint="Vacío = correo por defecto.">
                <Input type="email" value={value.reply_to} maxLength={150} onChange={(e) => set("reply_to", e.target.value)} />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contenido</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">
              Usa **texto** para negrita. Variables: {"{{nombre}}"} y {"{{empresa}}"}.
            </p>
            {value.blocks.map((b, i) => (
              <div key={i} className="flex flex-col gap-3 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{BLOCKS[b.type].label}</Badge>
                    {!isComplete(b) && <span className="text-xs text-amber-600">Incompleto: no aparece en la vista previa</span>}
                  </div>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Bajar"
                      disabled={i === value.blocks.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDownIcon />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Quitar"
                      onClick={() => setBlocks(value.blocks.filter((_, bi) => bi !== i))}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </div>
                <BlockEditor block={b} icons={icons} onChange={(nb) => setBlocks(value.blocks.map((x, bi) => (bi === i ? nb : x)))} />
              </div>
            ))}
            <div className="flex gap-2">
              <NativeSelect className="w-48" value={adding} onChange={(e) => setAdding(e.target.value as CampaignBlockType)}>
                {(Object.keys(BLOCKS) as CampaignBlockType[]).map((t) => (
                  <option key={t} value={t}>
                    {BLOCKS[t].label}
                  </option>
                ))}
              </NativeSelect>
              <Button type="button" variant="outline" onClick={() => setBlocks([...value.blocks, newBlock(adding)])}>
                <PlusIcon /> Agregar bloque
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audiencia</CardTitle>
          </CardHeader>
          <CardContent>
            <AudienceEditor value={value.audience} onChange={(a) => set("audience", a)} />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-2 xl:sticky xl:top-4 xl:self-start">
        <span className="text-sm font-medium">Vista previa</span>
        <EmailPreviewFrame html={html} loading={loading} />
      </div>
    </div>
  );
}
