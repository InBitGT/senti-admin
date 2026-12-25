"use client";

import { PageHeader, Pagination, QueryView } from "@/components/common/page";
import { StatusBadge } from "@/components/common/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/format";
import { useCampaigns } from "@/src/hooks";
import type { CampaignStatus } from "@/src/types";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type StatusTab = "" | CampaignStatus;

export default function CampaignsPage() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusTab>("");
  const [page, setPage] = useState(1);
  const { list } = useCampaigns({ search: search || undefined, campaign_status: status || undefined, page, page_size: 20 });

  return (
    <>
      <PageHeader
        title="Campañas de correo"
        description="Correos masivos a las empresas, con el diseño de Senti."
        actions={
          <Link href="/campaigns/new" className={buttonVariants()}>
            <PlusIcon /> Nueva campaña
          </Link>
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
          <Input className="w-64" placeholder="Buscar por nombre o asunto" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>
        <Tabs
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
          items={[
            { value: "", label: "Todas" },
            { value: "draft", label: "Borradores" },
            { value: "sending", label: "Enviando" },
            { value: "sent", label: "Enviadas" },
            { value: "partial", label: "Con fallos" },
          ]}
        />
      </div>

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => !d.data?.length} emptyMessage="No hay campañas">
          {(res) => (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaña</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Destinatarios</TableHead>
                    <TableHead className="text-right">Enviados</TableHead>
                    <TableHead className="text-right">Fallidos</TableHead>
                    <TableHead>Envío</TableHead>
                    <TableHead>Creada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {res.data.map((c) => (
                    <TableRow key={c.id} data-clickable onClick={() => router.push(`/campaigns/${c.id}`)}>
                      <TableCell>
                        <div className="font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{c.subject}</div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="campaign" value={c.campaign_status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{c.total_recipients || "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{c.sent_count || "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{c.failed_count || "—"}</TableCell>
                      <TableCell>{formatDateTime(c.started_at)}</TableCell>
                      <TableCell>{formatDateTime(c.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={res.page} totalPages={res.total_pages} total={res.total} onChange={setPage} />
            </>
          )}
        </QueryView>
      </Card>
    </>
  );
}
