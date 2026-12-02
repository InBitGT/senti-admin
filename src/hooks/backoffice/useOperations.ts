import { deletionService, tenantService, webhookService } from "@/src/service";
import { WebhookFilters } from "@/src/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useTenants = () => {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.tenants });
  };
  const list = useQuery({ queryKey: qk.tenants, queryFn: tenantService.list });
  const migrationStatus = useQuery({ queryKey: qk.migrationStatus, queryFn: tenantService.migrationStatus });
  const update = useMutation({ mutationFn: tenantService.update, onSuccess: refresh });
  const setBusinessType = useMutation({ mutationFn: tenantService.setBusinessType, onSuccess: refresh });
  const assignOwner = useMutation({ mutationFn: tenantService.assignOwner, onSuccess: refresh });
  return { list, migrationStatus, update, setBusinessType, assignOwner };
};

export const useTenant = (id?: number) => {
  const sid = id as number;
  const detail = useQuery({ queryKey: qk.tenant(id ?? 0), queryFn: () => tenantService.get(sid), enabled: !!id });
  const members = useQuery({ queryKey: [...qk.tenant(id ?? 0), "members"], queryFn: () => tenantService.members(sid), enabled: !!id });
  return { detail, members };
};

export const useTenantDeletion = () => {
  const qc = useQueryClient();
  const scheduled = useQuery({ queryKey: qk.deletions, queryFn: deletionService.scheduled });
  const simulate = useMutation({ mutationFn: deletionService.simulate });
  const execute = useMutation({
    mutationFn: deletionService.execute,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.deletions });
      qc.invalidateQueries({ queryKey: qk.tenants });
    },
  });
  return { scheduled, simulate, execute };
};

export const useWebhookEvents = (filters?: WebhookFilters) => {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: [...qk.webhooks, filters ?? {}], queryFn: () => webhookService.list(filters) });
  const reprocess = useMutation({
    mutationFn: webhookService.reprocess,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.webhooks });
      qc.invalidateQueries({ queryKey: qk.alerts });
    },
  });
  return { list, reprocess };
};

export const useWebhookEvent = (id?: number) =>
  useQuery({ queryKey: qk.webhook(id ?? 0), queryFn: () => webhookService.get(id as number), enabled: !!id });

export const useOperationsStatus = () => {
  const alerts = useQuery({ queryKey: qk.alerts, queryFn: webhookService.alerts, refetchInterval: 60_000 });
  const health = useQuery({ queryKey: qk.health, queryFn: () => webhookService.recurrenteHealth(false) });
  const ping = useMutation({ mutationFn: () => webhookService.recurrenteHealth(true) });
  return { alerts, health, ping };
};
