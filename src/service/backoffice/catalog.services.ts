import { get, post, put, remove } from "@/apis";
import { ENDPOINT } from "@/lib";
import {
  Addon,
  AddonCreateInput,
  AddonFilters,
  AddonPrice,
  AddonPriceInput,
  AddonUpdateInput,
  BusinessType,
  BusinessTypeInput,
  BusinessTypeModule,
  ModuleItem,
  Paginated,
  Plan,
  PlanCreateInput,
  PlanFilters,
  PlanLimitInput,
  PlanPrice,
  PlanPriceInput,
  PlanUpdateInput,
  SyncPendingResult,
} from "@/src/types";
import { unwrap } from "./helpers";

export const businessTypeService = {
  list: async () => unwrap(await get<BusinessType[]>(ENDPOINT.businessType.list)) ?? [],
  get: async (id: number) => unwrap(await get<BusinessType>(ENDPOINT.businessType.byId(id))),
  create: async (data: BusinessTypeInput) =>
    unwrap(await post<BusinessType, BusinessTypeInput>(ENDPOINT.businessType.list, data), ["201"]),
  update: async ({ id, data }: { id: number; data: BusinessTypeInput }) =>
    unwrap(await put<string, BusinessTypeInput>(ENDPOINT.businessType.byId(id), data)),
  remove: async (id: number) => unwrap(await remove<string>(ENDPOINT.businessType.byId(id))),
  modules: async (id: number) =>
    unwrap(await get<BusinessTypeModule[]>(ENDPOINT.businessType.modules(id))) ?? [],
  setModules: async ({ id, modules }: { id: number; modules: { module_id: number; is_recommended: boolean }[] }) =>
    unwrap(await put<BusinessTypeModule[], { modules: typeof modules }>(ENDPOINT.businessType.modules(id), { modules })),
  moduleCatalog: async (businessTypeId?: number) =>
    unwrap(await get<ModuleItem[]>(ENDPOINT.businessType.moduleCatalog(businessTypeId))) ?? [],
};

export const planService = {
  list: async (filters?: PlanFilters) =>
    unwrap(await get<Paginated<Plan>>(ENDPOINT.plan.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<Plan>(ENDPOINT.plan.byId(id))),
  create: async (data: PlanCreateInput) =>
    unwrap(await post<Plan, PlanCreateInput>(ENDPOINT.plan.create, data), ["201", "207"]),
  update: async ({ id, data }: { id: number; data: PlanUpdateInput }) =>
    unwrap(await put<Plan, PlanUpdateInput>(ENDPOINT.plan.byId(id), data)),
  remove: async (id: number) => unwrap(await remove<string>(ENDPOINT.plan.remove(id))),
  addPrice: async ({ id, data }: { id: number; data: PlanPriceInput }) =>
    unwrap(await post<PlanPrice, PlanPriceInput>(ENDPOINT.plan.prices(id), data), ["201"]),
  setLimits: async ({ id, limits }: { id: number; limits: PlanLimitInput[] }) =>
    unwrap(await put<Plan, { limits: PlanLimitInput[] }>(ENDPOINT.plan.limits(id), { limits })),
  setBusinessTypes: async ({ id, businessTypeIds }: { id: number; businessTypeIds: number[] }) =>
    unwrap(await put<Plan, { business_type_ids: number[] }>(ENDPOINT.plan.businessTypes(id), { business_type_ids: businessTypeIds })),
  setAddons: async ({ id, addonIds }: { id: number; addonIds: number[] }) =>
    unwrap(await put<{ plan_id: number; addon_ids: number[] }, { addon_ids: number[] }>(ENDPOINT.plan.addons(id), { addon_ids: addonIds })),
  modules: async (id: number) =>
    unwrap(await get<{ plan_id: number; module_ids: number[] }>(ENDPOINT.plan.modules(id))),
  setModules: async ({ id, moduleIds }: { id: number; moduleIds: number[] }) =>
    unwrap(await put<{ plan_id: number; module_ids: number[] }, { module_ids: number[] }>(ENDPOINT.plan.modules(id), { module_ids: moduleIds })),
};

export const planPriceService = {
  updateAnchor: async ({ id, day, mode }: { id: number; day: number; mode?: PlanPrice["first_charge_mode"] }) =>
    unwrap(await put<PlanPrice, { billing_cycle_anchor_day: number; first_charge_mode?: string | null }>(
      ENDPOINT.planPrice.byId(id),
      { billing_cycle_anchor_day: day, first_charge_mode: mode ?? undefined },
    )),
  sync: async (id: number) => unwrap(await post<PlanPrice, Record<string, never>>(ENDPOINT.planPrice.sync(id), {})),
  archive: async (id: number) => unwrap(await post<PlanPrice, Record<string, never>>(ENDPOINT.planPrice.archive(id), {})),
  syncPending: async () =>
    unwrap(await post<SyncPendingResult, Record<string, never>>(ENDPOINT.planPrice.syncPending, {})),
};

export const addonService = {
  list: async (filters?: AddonFilters) =>
    unwrap(await get<Paginated<Addon>>(ENDPOINT.addon.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<Addon>(ENDPOINT.addon.byId(id))),
  create: async (data: AddonCreateInput) =>
    unwrap(await post<Addon, AddonCreateInput>(ENDPOINT.addon.create, data), ["201"]),
  update: async ({ id, data }: { id: number; data: AddonUpdateInput }) =>
    unwrap(await put<Addon, AddonUpdateInput>(ENDPOINT.addon.byId(id), data)),
  remove: async (id: number) => unwrap(await remove<string>(ENDPOINT.addon.byId(id))),
  addPrice: async ({ id, data }: { id: number; data: AddonPriceInput }) =>
    unwrap(await post<AddonPrice, AddonPriceInput>(ENDPOINT.addon.prices(id), data), ["201"]),
  syncPrice: async (id: number) =>
    unwrap(await post<AddonPrice, Record<string, never>>(ENDPOINT.addon.priceSync(id), {})),
  archivePrice: async (id: number) =>
    unwrap(await post<AddonPrice, Record<string, never>>(ENDPOINT.addon.priceArchive(id), {})),
};
