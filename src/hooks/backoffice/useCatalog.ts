import { addonService, businessTypeService, planPriceService, planService } from "@/src/service";
import { AddonFilters, PlanFilters } from "@/src/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useBusinessTypes = () => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.businessTypes });
  const list = useQuery({ queryKey: qk.businessTypes, queryFn: businessTypeService.list });
  const create = useMutation({ mutationFn: businessTypeService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: businessTypeService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: businessTypeService.remove, onSuccess: refresh });
  const setModules = useMutation({ mutationFn: businessTypeService.setModules, onSuccess: refresh });
  return { list, create, update, remove, setModules };
};

export const useBusinessTypeModules = (id?: number) =>
  useQuery({
    queryKey: qk.businessTypeModules(id ?? 0),
    queryFn: () => businessTypeService.modules(id as number),
    enabled: !!id,
  });

export const useModuleCatalog = (businessTypeId?: number) =>
  useQuery({
    queryKey: qk.moduleCatalog(businessTypeId),
    queryFn: () => businessTypeService.moduleCatalog(businessTypeId),
  });

export const usePlans = (filters?: PlanFilters) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.plans });
  const list = useQuery({ queryKey: [...qk.plans, filters ?? {}], queryFn: () => planService.list(filters) });
  const create = useMutation({ mutationFn: planService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: planService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: planService.remove, onSuccess: refresh });
  const addPrice = useMutation({ mutationFn: planService.addPrice, onSuccess: refresh });
  const setLimits = useMutation({ mutationFn: planService.setLimits, onSuccess: refresh });
  const setBusinessTypes = useMutation({ mutationFn: planService.setBusinessTypes, onSuccess: refresh });
  const setAddons = useMutation({ mutationFn: planService.setAddons, onSuccess: refresh });
  const setModules = useMutation({ mutationFn: planService.setModules, onSuccess: refresh });
  const updatePriceAnchor = useMutation({ mutationFn: planPriceService.updateAnchor, onSuccess: refresh });
  const syncPrice = useMutation({ mutationFn: planPriceService.sync, onSuccess: refresh });
  const archivePrice = useMutation({ mutationFn: planPriceService.archive, onSuccess: refresh });
  const syncPending = useMutation({ mutationFn: planPriceService.syncPending, onSuccess: refresh });
  return {
    list, create, update, remove, addPrice, setLimits, setBusinessTypes, setAddons, setModules,
    updatePriceAnchor, syncPrice, archivePrice, syncPending,
  };
};

export const usePlan = (id?: number) =>
  useQuery({ queryKey: qk.plan(id ?? 0), queryFn: () => planService.get(id as number), enabled: !!id });

export const useAddons = (filters?: AddonFilters) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.addons });
  const list = useQuery({ queryKey: [...qk.addons, filters ?? {}], queryFn: () => addonService.list(filters) });
  const create = useMutation({ mutationFn: addonService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: addonService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: addonService.remove, onSuccess: refresh });
  const addPrice = useMutation({ mutationFn: addonService.addPrice, onSuccess: refresh });
  const syncPrice = useMutation({ mutationFn: addonService.syncPrice, onSuccess: refresh });
  const archivePrice = useMutation({ mutationFn: addonService.archivePrice, onSuccess: refresh });
  return { list, create, update, remove, addPrice, syncPrice, archivePrice };
};

export const useAddon = (id?: number) =>
  useQuery({ queryKey: qk.addon(id ?? 0), queryFn: () => addonService.get(id as number), enabled: !!id });
