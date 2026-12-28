import { AddonPrice, Addon, PlanPrice } from "./catalog.types";

export type SubscriptionStatus = "incomplete" | "active" | "past_due" | "paused" | "canceled" | "expired";

export interface Subscription {
  id: number;
  tenant_id: number;
  plan_id: number;
  plan?: { id: number; code: string | null; name: string; description: string } | null;
  plan_price_id: number | null;
  plan_price?: PlanPrice | null;
  scheduled_plan_price_id: number | null;
  subscription_status: SubscriptionStatus;
  astarted_at: string;
  renew_at: string;
  end_at: string | null;
  next_payment_attempt_at: string | null;
  trial_ends_at: string | null;
  cancel_at_period_end: boolean;
  cancel_reason: string | null;
  data_deletion_at: string | null;
  past_due_since: string | null;
  created_at: string;
}

export interface GatewayInfo {
  gateway_status: string;
  card_brand?: string;
  card_last4?: string;
  next_payment_attempt_at?: string;
}

export interface SubscriptionDetail extends Subscription {
  gateway: GatewayInfo | null;
  sync_trace?: string[];
  sync_error?: string;
}

export interface SubscriptionFilters {
  tenant_id?: number;
  plan_id?: number;
  subscription_status?: SubscriptionStatus[];
  page?: number;
  page_size?: number;
}

export interface SubscriptionHistory {
  id: number;
  suscription_id: number;
  from_status: string | null;
  to_status: string | null;
  from_plan_price_id: number | null;
  to_plan_price_id: number | null;
  source: "backoffice" | "client" | "webhook";
  event_id: number | null;
  user_id: number | null;
  note: string | null;
  created_at: string;
}

export interface ChangePlanPreview {
  subscription_id: number;
  from_plan_price_id: number | null;
  to_plan_price_id: number;
  direction: "upgrade" | "downgrade";
  mode: "now_and_charge" | "next_cycle";
  amount_due_now_in_cents: number;
  currency: string;
  next_payment_at?: string;
  addons_to_remove: { addon_id: number; name: string; reason: string }[];
}

export interface CancelInput {
  reason?: string;
  immediate?: boolean;
  force?: boolean;
}

export interface SubscriptionAddon {
  id: number;
  suscription_id: number;
  addon_id: number;
  addon?: Addon;
  addon_price_id: number;
  addon_price?: AddonPrice;
  module_id: number | null;
  quantity: number;
  addon_status: "pending" | "active" | "removing" | "removed" | "failed";
  started_at: string | null;
  ends_at: string | null;
  last_error: string | null;
}

export interface UsageItem {
  limit_key: "users" | "branches" | "warehouses";
  plan_value: number;
  extra: number;
  max_value: number;
  used: number;
  unlimited: boolean;
}

export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded" | "disputed";

export interface Payment {
  id: number;
  tenant_id: number;
  subscription_id: number;
  gateway_subscription_id: number | null;
  recurrente_intent_id: string;
  recurrente_payment_id: string | null;
  amount_in_cents: number;
  currency: string;
  payment_status: PaymentStatus;
  failure_reason: string | null;
  receipt_number: string | null;
  tax_invoice_url: string | null;
  refunded_amount_in_cents: number;
  paid_at: string | null;
  created_at: string;
}

export interface PaymentFilters {
  tenant_id?: number;
  subscription_id?: number;
  payment_status?: PaymentStatus[];
  from?: string;
  to?: string;
  page?: number;
  page_size?: number;
}

export interface Refund {
  id: number;
  payment_id: number;
  recurrente_refund_id: string;
  amount_in_cents: number;
  refund_status: "pending" | "succeeded" | "failed" | "voided";
  failure_reason: string | null;
  reason: string | null;
  user_id: number | null;
  created_at: string;
}

export interface RefundInput {
  amount_in_cents?: number;
  reason: string;
}

export interface Dispute {
  id: number;
  recurrente_dispute_id: string;
  payment_id: number | null;
  tenant_id: number | null;
  dispute_status: string;
  reason: string;
  alerted_at: string | null;
  created_at: string;
  update_at: string;
}

export type BillingCardFilter = "" | "with" | "without";

export interface BillingCustomer {
  id: number;
  owner_user_id: number;
  email: string;
  full_name: string;
  nit: string;
  recurrente_customer_id: string | null;
  card_brand: string | null;
  card_last4: string | null;
  tenant_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface BillingCustomerFilters {
  search?: string;
  owner_user_id?: number;
  tenant_id?: number;
  card?: BillingCardFilter;
  page?: number;
  page_size?: number;
}
