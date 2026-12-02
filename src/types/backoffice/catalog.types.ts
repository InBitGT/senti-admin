export type LimitKey = "users" | "branches" | "warehouses";
export type BillingInterval = "week" | "month" | "year";
export type SyncStatus = "pending" | "synced" | "error";
export type FirstChargeMode = "prorate" | "full" | "defer";

export interface BusinessType {
  id: number;
  code: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  status: boolean;
}

export interface BusinessTypeInput {
  code: string;
  name: string;
  description?: string;
  icon?: string;
  sort_order?: number;
}

export interface BusinessTypeModule {
  module_id: number;
  name: string;
  icon: string;
  path: string;
  parent_id: number | null;
  is_recommended: boolean;
}

export interface ModuleItem {
  id: number;
  name: string;
  description: string;
  icon: string;
  path: string;
  parent_id: number | null;
}

export interface PlanPrice {
  id: number;
  plan_id: number;
  currency: string;
  amount_in_cents: number;
  billing_interval: BillingInterval;
  billing_interval_count: number;
  free_trial_interval: BillingInterval | null;
  free_trial_interval_count: number | null;
  billing_cycle_anchor_day: number | null;
  first_charge_mode: FirstChargeMode | null;
  periods_before_allowed_to_cancel: number | null;
  periods_before_automatic_cancellation: number | null;
  sync_status: SyncStatus;
  sync_error: string | null;
  is_sellable: boolean;
  created_at: string;
}

export interface PlanPriceInput {
  amount_in_cents: number;
  currency?: "USD";
  billing_interval: BillingInterval;
  billing_interval_count?: number;
  free_trial_interval?: BillingInterval;
  free_trial_interval_count?: number;
  billing_cycle_anchor_day?: number;
  first_charge_mode?: FirstChargeMode;
  periods_before_allowed_to_cancel?: number;
  periods_before_automatic_cancellation?: number;
}

export interface PlanLimit {
  id: number;
  plan_id: number;
  limit_key: LimitKey;
  max_value: number | null;
}

export interface PlanLimitInput {
  limit_key: LimitKey;
  max_value: number | null;
}

export interface Plan {
  id: number;
  code: string | null;
  name: string;
  description: string;
  is_public: boolean;
  sort_order: number;
  prices: PlanPrice[];
  limits: PlanLimit[];
  business_type_ids: number[];
  module_ids?: number[] | null;
  module_error?: string;
  status: boolean;
  created_at: string;
  update_at: string;
}

export interface PlanCreateInput {
  code: string;
  name: string;
  description?: string;
  is_public?: boolean;
  sort_order?: number;
  prices?: PlanPriceInput[];
  limits?: PlanLimitInput[];
  business_type_ids?: number[];
  module_ids?: number[];
}

export interface PlanUpdateInput {
  code?: string;
  name?: string;
  description?: string;
  is_public?: boolean;
  sort_order?: number;
}

export interface PlanFilters {
  search?: string;
  is_public?: boolean;
  page?: number;
  page_size?: number;
}

export interface SyncPendingResult {
  synced: number;
  failed: number;
  prices: PlanPrice[];
}

export type AddonKind = "module" | "capacity";

export interface AddonPrice {
  id: number;
  addon_id: number;
  currency: string;
  amount_in_cents: number;
  billing_interval: BillingInterval;
  billing_interval_count: number;
  sync_status: SyncStatus;
  sync_error: string | null;
  is_sellable: boolean;
}

export interface Addon {
  id: number;
  addon_kind: AddonKind;
  module_id: number | null;
  limit_key: LimitKey | null;
  unit_size: number;
  name: string;
  description: string;
  sort_order: number;
  prices?: AddonPrice[];
  created_at: string;
}

export interface AddonPriceInput {
  amount_in_cents: number;
  currency?: "USD";
  billing_interval: BillingInterval;
  billing_interval_count?: number;
}

export interface AddonCreateInput {
  addon_kind: AddonKind;
  module_id?: number;
  limit_key?: LimitKey;
  unit_size?: number;
  name: string;
  description?: string;
  sort_order?: number;
  prices?: AddonPriceInput[];
}

export interface AddonUpdateInput {
  name?: string;
  description?: string;
  sort_order?: number;
  unit_size?: number;
}

export interface AddonFilters {
  search?: string;
  addon_kind?: AddonKind;
  page?: number;
  page_size?: number;
}
