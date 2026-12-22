import { menuModuleService, roleService, staffService } from "@/src/service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useMenuModules = () => {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.menuModules.all });
    qc.invalidateQueries({ queryKey: qk.roles.all });
    qc.invalidateQueries({ queryKey: qk.modules.all });
  };
  const list = useQuery({ queryKey: qk.menuModules.list(), queryFn: () => menuModuleService.list(true) });
  const create = useMutation({ mutationFn: menuModuleService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: menuModuleService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: menuModuleService.remove, onSuccess: refresh });
  return { list, create, update, remove };
};

export const usePermissions = () =>
  useQuery({ queryKey: qk.permissions.list(), queryFn: menuModuleService.permissions, staleTime: 5 * 60_000 });

export const useRoles = () => {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.roles.all });
    qc.invalidateQueries({ queryKey: qk.menuModules.all });
  };
  const list = useQuery({ queryKey: qk.roles.list(), queryFn: () => roleService.list(true) });
  const create = useMutation({ mutationFn: roleService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: roleService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: roleService.remove, onSuccess: refresh });
  return { list, create, update, remove };
};

export const useRole = (id?: number) => {
  const qc = useQueryClient();
  const detail = useQuery({ queryKey: qk.roles.detail(id), queryFn: () => roleService.get(id as number), enabled: !!id });
  const modules = useQuery({
    queryKey: qk.roles.part(id, "modules"),
    queryFn: () => roleService.modules(id as number),
    enabled: !!id,
  });
  const setModules = useMutation({
    mutationFn: roleService.setModules,
    onSuccess: (data) => {
      qc.setQueryData(qk.roles.part(id, "modules"), data);
      qc.invalidateQueries({ queryKey: qk.menuModules.all });
    },
  });
  return { detail, modules, setModules };
};

export const useStaff = (enabled = true) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.staff.all });
  const list = useQuery({ queryKey: qk.staff.list(), queryFn: staffService.list, enabled });
  const create = useMutation({ mutationFn: staffService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: staffService.update, onSuccess: refresh });
  const resetPassword = useMutation({ mutationFn: staffService.resetPassword });
  return { list, create, update, resetPassword };
};
