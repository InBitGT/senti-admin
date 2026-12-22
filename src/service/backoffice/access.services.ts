import { get, post, put, remove } from "@/apis";
import { ENDPOINT } from "@/lib";
import {
  MenuModule,
  MenuModuleInput,
  Permission,
  Role,
  RoleInput,
  RoleModule,
  RoleModules,
  StaffCreateInput,
  StaffUpdateInput,
  StaffUser,
} from "@/src/types";
import { unwrap } from "./helpers";

type OperationResult = { success: boolean; message: string };

export const menuModuleService = {
  list: async (includeInactive = true) =>
    unwrap(await get<MenuModule[]>(ENDPOINT.access.menuModules({ include_inactive: includeInactive }))) ?? [],
  create: async (data: MenuModuleInput) =>
    unwrap(await post<MenuModule, MenuModuleInput>(ENDPOINT.access.menuModules(), data), ["201"]),
  update: async ({ id, data }: { id: number; data: MenuModuleInput }) =>
    unwrap(await put<MenuModule, MenuModuleInput>(ENDPOINT.access.menuModule(id), data)),
  remove: async (id: number) => unwrap(await remove<OperationResult>(ENDPOINT.access.menuModule(id))),
  permissions: async () => unwrap(await get<Permission[]>(ENDPOINT.access.permissions)) ?? [],
};

export const roleService = {
  list: async (includeInactive = true) =>
    unwrap(await get<Role[]>(ENDPOINT.access.roles({ include_inactive: includeInactive }))) ?? [],
  get: async (id: number) => unwrap(await get<Role>(ENDPOINT.access.role(id))),
  create: async (data: RoleInput) => unwrap(await post<Role, RoleInput>(ENDPOINT.access.roles(), data), ["201"]),
  update: async ({ id, data }: { id: number; data: RoleInput }) =>
    unwrap(await put<Role, RoleInput>(ENDPOINT.access.role(id), data)),
  remove: async (id: number) => unwrap(await remove<OperationResult>(ENDPOINT.access.role(id))),
  modules: async (id: number) => unwrap(await get<RoleModules>(ENDPOINT.access.roleModules(id))),
  setModules: async ({ id, modules }: { id: number; modules: RoleModule[] }) =>
    unwrap(await put<RoleModules, { modules: RoleModule[] }>(ENDPOINT.access.roleModules(id), { modules })),
};

export const staffService = {
  list: async () => unwrap(await get<StaffUser[]>(ENDPOINT.staff.list)) ?? [],
  create: async (data: StaffCreateInput) =>
    unwrap(await post<StaffUser, StaffCreateInput>(ENDPOINT.staff.list, data), ["201"]),
  update: async ({ id, data }: { id: number; data: StaffUpdateInput }) =>
    unwrap(await put<StaffUser, StaffUpdateInput>(ENDPOINT.staff.byId(id), data)),
  resetPassword: async ({ id, password }: { id: number; password: string }) =>
    unwrap(await post<string, { new_password: string }>(ENDPOINT.staff.resetPassword(id), { new_password: password })),
};
