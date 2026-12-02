import { get, post, put } from "@/apis";
import { ENDPOINT } from "@/lib";
import {
  AlertSummary,
  DeletionReport,
  MigrationStatus,
  Paginated,
  RecurrenteHealth,
  ScheduledDeletion,
  Tenant,
  TenantMember,
  WebhookEvent,
  WebhookFilters,
} from "@/src/types";
import { unwrap, withActor } from "./helpers";

export const tenantService = {
  list: async () => unwrap(await get<Tenant[]>(ENDPOINT.tenant.list)) ?? [],
  get: async (id: number) => unwrap(await get<Tenant>(ENDPOINT.tenant.byId(id))),
  update: async ({ id, data }: { id: number; data: Partial<Tenant> }) =>
    unwrap(await put<string, Partial<Tenant>>(ENDPOINT.tenant.byId(id), data)),
  members: async (id: number) => unwrap(await get<TenantMember[]>(ENDPOINT.tenant.members(id))) ?? [],
  migrationStatus: async () => unwrap(await get<MigrationStatus>(ENDPOINT.tenant.migrationStatus)),
  setBusinessType: async ({ tenantIds, businessTypeId, onlyMissing = true }: { tenantIds: number[]; businessTypeId: number; onlyMissing?: boolean }) =>
    unwrap(await put<{ updated: number }, object>(ENDPOINT.tenant.bulkBusinessType, {
      tenant_ids: tenantIds,
      business_type_id: businessTypeId,
      only_missing: onlyMissing,
    })),
  assignOwner: async ({ id, userId }: { id: number; userId: number }) =>
    unwrap(await post<string, { user_id: number }>(ENDPOINT.tenant.assignOwner(id), { user_id: userId })),
};

export const deletionService = {
  scheduled: async () => unwrap(await get<ScheduledDeletion[]>(ENDPOINT.tenant.deletions)) ?? [],
  simulate: async ({ tenantId, reason }: { tenantId: number; reason?: string }) =>
    unwrap(await post<DeletionReport, object>(ENDPOINT.tenant.deleteData(tenantId), { dry_run: true, reason }), ["200", "207"]),
  execute: async ({ tenantId, reason }: { tenantId: number; reason: string }) =>
    unwrap(await post<DeletionReport, object>(
      ENDPOINT.tenant.deleteData(tenantId),
      withActor({ dry_run: false, confirm: `BORRAR ${tenantId}`, reason }),
    ), ["200", "207"]),
};

export const webhookService = {
  list: async (filters?: WebhookFilters) =>
    unwrap(await get<Paginated<WebhookEvent>>(ENDPOINT.webhook.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<WebhookEvent>(ENDPOINT.webhook.byId(id))),
  reprocess: async (id: number) =>
    unwrap(await post<WebhookEvent, Record<string, never>>(ENDPOINT.webhook.reprocess(id), {})),
  alerts: async () => unwrap(await get<AlertSummary>(ENDPOINT.webhook.alerts)),
  recurrenteHealth: async (ping = false) => unwrap(await get<RecurrenteHealth>(ENDPOINT.health.recurrente(ping))),
};
