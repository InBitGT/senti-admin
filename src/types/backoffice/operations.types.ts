export interface Tenant {
  id: number;
  code: string;
  name: string;
  picture?: string;
  nit?: string;
  phone?: string;
  email?: string;
  business_type_id: number | null;
  address_id: number;
  status: boolean;
  created_at?: string;
}

export interface TenantMember {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role_id: number;
  role_name: string;
  is_owner: boolean;
  is_active: boolean;
  last_access_at: string | null;
}

export interface MigrationStatus {
  tenants_total: number;
  tenants_without_business_type: number;
  tenant_ids_without_business_type: number[];
  tenants_without_owner: number;
  tenant_ids_without_owner: number[];
  users_without_workspace: number;
  user_ids_without_workspace: number[];
}

export interface DeletionTableCount {
  table: string;
  rows: number;
}

export interface DeletionServiceResult {
  success: boolean;
  service: string;
  error_message?: string;
  tables?: DeletionTableCount[];
  dry_run: boolean;
}

export interface DeletionReport {
  tenant_id: number;
  dry_run: boolean;
  success: boolean;
  services: DeletionServiceResult[];
  skipped?: string[];
}

export interface ScheduledDeletion {
  tenant_id: number;
  data_deletion_at: string;
  deletion_status: "pending" | "dry_run" | "done" | "failed" | "canceled" | null;
  last_error: string | null;
  data_deleted_at: string | null;
}

export type ProcessingStatus = "received" | "processing" | "processed" | "failed" | "ignored";
export type ForwardStatus = "pending" | "sent" | "failed" | "skipped";

export interface WebhookEvent {
  id: number;
  svix_id: string;
  event_type: string;
  processing_status: ProcessingStatus;
  forward_status: ForwardStatus;
  attempts: number;
  last_error: string | null;
  received_at: string;
  processed_at: string | null;
  payload?: unknown;
}

export interface WebhookFilters {
  processing_status?: ProcessingStatus[];
  forward_status?: ForwardStatus[];
  event_type?: string;
  sort?: string;
  page?: number;
  page_size?: number;
}

export interface AlertSummary {
  processing_failed: number;
  forward_failed: number;
  exhausted: number;
  stuck: number;
  open_disputes: number;
  pending_alerts: number;
}

export interface RecurrenteHealth {
  app_env: string;
  production: boolean;
  key_mode: "live" | "test" | "missing" | "unknown";
  api_url: string;
  webhook_configured: boolean;
  config_error?: string;
  ping?: string;
}
