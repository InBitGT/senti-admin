"use client";

import { CampaignEditor, emptyCampaign } from "@/components/campaigns/campaign-editor";
import { notify } from "@/components/common/mutation";
import { PageHeader } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/skeleton";
import { useCampaigns } from "@/src/hooks";
import type { Campaign, CampaignInput } from "@/src/types";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewCampaignPage() {
  const router = useRouter();
  const { create } = useCampaigns();
  const [form, setForm] = useState<CampaignInput>(emptyCampaign);

  return (
    <>
      <PageHeader
        title="Nueva campaña"
        back={{ href: "/campaigns", label: "Campañas" }}
        actions={
          <Button
            disabled={create.isPending || !form.name.trim() || !form.subject.trim()}
            onClick={() => create.mutate(form, notify<Campaign>("Borrador guardado", (c) => router.replace(`/campaigns/${c.id}`)))}
          >
            {create.isPending && <Spinner />}
            Guardar borrador
          </Button>
        }
      />
      <CampaignEditor value={form} onChange={setForm} />
    </>
  );
}
