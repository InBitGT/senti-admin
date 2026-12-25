import { deletionService, tenantService, webhookService } from "@/src/service";
import { WebhookFilters } from "@/src/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { qk } from "./keys";

export const useTenants = () => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.tenants.all });
  const list = useQuery({ queryKey: qk.tenants.list(), queryFn: tenantService.list });
  const migrationStatus = useQuery({ queryKey: qk.tenants.migrationStatus(), queryFn: tenantService.migrationStatus });
  const update = useMutation({ mutationFn: tenantService.update, onSuccess: refresh });
  const setBusinessType = useMutation({ mutationFn: tenantService.setBusinessType, onSuccess: refresh });
  const assignOwner = useMutation({ mutationFn: tenantService.assignOwner, onSuccess: refresh });
  return { list, migrationStatus, update, setBusinessType, assignOwner };
};

export const useTenantNames = () => {
  const list = useQuery({ queryKey: qk.tenants.list(), queryFn: tenantService.list });
  return useMemo(() => new Map((list.data ?? []).map((t) => [t.id, t.name])), [list.data]);
};

export const useTenant = (id?: number) => {
  const sid = id as number;
  const detail = useQuery({ queryKey: qk.tenants.detail(id), queryFn: () => tenantService.get(sid), enabled: !!id });
  const members = useQuery({ queryKey: qk.tenants.part(id, "members"), queryFn: () => tenantService.members(sid), enabled: !!id });
  return { detail, members };
};

export const useTenantDeletion = () => {
  const qc = useQueryClient();
  const scheduled = useQuery({ queryKey: qk.deletions.list(), queryFn: deletionService.scheduled });
  const simulate = useMutation({ mutationFn: deletionService.simulate });
  const execute = useMutation({
    mutationFn: deletionService.execute,
    onSuccess: () => {
      for (const key of [qk.deletions.all, qk.tenants.all, qk.subscriptions.all, qk.payments.all, qk.billingCustomers.all]) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
  });
  return { scheduled, simulate, execute };
};

export const useWebhookEvents = (filters?: WebhookFilters) => {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: qk.webhooks.list(filters), queryFn: () => webhookService.list(filters) });
  const reprocess = useMutation({
    mutationFn: webhookService.reprocess,
    onSuccess: () => {
      for (const key of [qk.webhooks.all, qk.operations.all, qk.subscriptions.all, qk.payments.all, qk.disputes.all, qk.billingCustomers.all]) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
  });
  return { list, reprocess };
};

export const useWebhookEvent = (id?: number) =>
  useQuery({ queryKey: qk.webhooks.detail(id), queryFn: () => webhookService.get(id as number), enabled: !!id });

export const useOperationsStatus = () => {
  const alerts = useQuery({ queryKey: qk.operations.alerts(), queryFn: webhookService.alerts, refetchInterval: 60_000 });
  const health = useQuery({ queryKey: qk.operations.health(), queryFn: () => webhookService.recurrenteHealth(false) });
  const ping = useMutation({ mutationFn: () => webhookService.recurrenteHealth(true) });
  return { alerts, health, ping };
};
