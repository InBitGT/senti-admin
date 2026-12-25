import { campaignService } from "@/src/service";
import type { CampaignFilters, RecipientFilters } from "@/src/types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useCampaigns = (filters?: CampaignFilters) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.campaigns.all });
  const list = useQuery({
    queryKey: qk.campaigns.list(filters),
    queryFn: () => campaignService.list(filters),
    placeholderData: keepPreviousData,
  });
  const create = useMutation({ mutationFn: campaignService.create, onSuccess: refresh });
  const duplicate = useMutation({ mutationFn: campaignService.duplicate, onSuccess: refresh });
  const remove = useMutation({ mutationFn: campaignService.remove, onSuccess: refresh });
  return { list, create, duplicate, remove };
};

export const useCampaign = (id?: number) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.campaigns.all });
  const detail = useQuery({
    queryKey: qk.campaigns.detail(id),
    queryFn: () => campaignService.get(id as number),
    enabled: !!id,
    refetchInterval: (q) => (q.state.data?.running || q.state.data?.campaign_status === "sending" ? 3000 : false),
  });
  const update = useMutation({ mutationFn: campaignService.update, onSuccess: refresh });
  const test = useMutation({ mutationFn: campaignService.test });
  const send = useMutation({ mutationFn: campaignService.send, onSuccess: refresh });
  const refreshStatus = useMutation({ mutationFn: campaignService.refresh, onSuccess: refresh });
  return { detail, update, test, send, refreshStatus };
};

export const useCampaignRecipients = (id: number | undefined, filters: RecipientFilters, live: boolean) =>
  useQuery({
    queryKey: [...qk.campaigns.part(id, "recipients"), filters],
    queryFn: () => campaignService.recipients({ id: id as number, filters }),
    enabled: !!id,
    placeholderData: keepPreviousData,
    refetchInterval: live ? 3000 : false,
  });

export const useCampaignTools = () => {
  const preview = useMutation({ mutationFn: campaignService.preview });
  const audience = useMutation({ mutationFn: campaignService.audience });
  return { preview, audience };
};
