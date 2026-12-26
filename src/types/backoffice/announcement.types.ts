export type AnnouncementKind = "promo" | "addon" | "info" | "update";
export type AnnouncementAudience = "all" | "tenants" | "business_types" | "plans";
export type AnnouncementState = "inactive" | "scheduled" | "live" | "expired";

export interface AnnouncementInput {
  title: string;
  body: string;
  kind: AnnouncementKind;
  image_url: string;
  cta_label: string;
  cta_path: string;
  cta_url: string;
  audience_type: AnnouncementAudience;
  tenant_ids: number[];
  business_type_ids: number[];
  plan_ids: number[];
  role_ids: number[];
  starts_at: string;
  ends_at: string;
  priority: number;
  active: boolean;
}

export interface Announcement extends Omit<AnnouncementInput, "ends_at"> {
  id: number;
  ends_at: string | null;
  state: AnnouncementState;
  views_count: number;
  clicks_count: number;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementFilters {
  search?: string;
  state?: string;
  page?: number;
  page_size?: number;
}
