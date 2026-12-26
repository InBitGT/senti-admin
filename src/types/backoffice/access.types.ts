export interface MenuModule {
  id: number;
  name: string;
  description: string;
  icon: string;
  path: string;
  parent_id: number | null;
  active: boolean;
  roles_count: number;
  new_until: string | null;
}

export interface MenuModuleInput {
  name: string;
  description: string;
  icon: string;
  path: string;
  parent_id: number | null;
  active?: boolean;
  new_until?: string;
}

export interface Permission {
  id: number;
  key: string;
  description: string;
}

export interface Role {
  id: number;
  name: string;
  description: string;
  active: boolean;
  users_count: number;
  created_at: string;
}

export interface RoleInput {
  name: string;
  description: string;
  active?: boolean;
}

export interface RoleModule {
  module_id: number;
  permissions: string[];
}

export interface RoleModules {
  role_id: number;
  modules: RoleModule[];
}

export interface StaffUser {
  id: number;
  email: string;
  full_name: string;
  role: "admin" | "support";
  is_active: boolean;
  created_by: number | null;
  created_at: string;
}

export interface StaffCreateInput {
  email: string;
  full_name: string;
  password: string;
  role: StaffUser["role"];
}

export interface StaffUpdateInput {
  full_name?: string;
  role?: StaffUser["role"];
  is_active?: boolean;
}
