export type CampaignStatus = "draft" | "sending" | "sent" | "partial" | "failed";
export type RecipientStatus = "pending" | "queued" | "sending" | "sent" | "retrying" | "failed";
export type AudienceType = "all" | "tenants" | "subscription";
export type AudienceRecipients = "owner" | "members";
export type CampaignBlockType = "heading" | "text" | "box" | "button" | "details" | "divider" | "spacer";

export interface CampaignBlock {
  type: CampaignBlockType;
  fields: Record<string, string>;
  rows?: string[][];
}

export interface CampaignAudience {
  type: AudienceType;
  tenant_ids?: number[];
  subscription_status?: string[];
  plan_id?: number;
  recipients: AudienceRecipients;
}

export interface CampaignInput {
  name: string;
  subject: string;
  preheader: string;
  from_name: string;
  reply_to: string;
  blocks: CampaignBlock[];
  audience: CampaignAudience;
}

export interface Campaign extends CampaignInput {
  id: number;
  campaign_status: CampaignStatus;
  total_recipients: number;
  queued_count: number;
  sent_count: number;
  failed_count: number;
  created_by: number | null;
  sent_by: number | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  update_at: string;
  running: boolean;
}

export interface CampaignRecipient {
  id: number;
  campaign_id: number;
  email: string;
  tenant_id: number;
  tenant_name: string;
  user_id: number | null;
  username: string;
  first_name: string;
  last_name: string;
  email_id: number | null;
  send_status: RecipientStatus;
  last_error: string;
  created_at: string;
  update_at: string;
}

export interface CampaignFilters {
  search?: string;
  campaign_status?: string;
  page?: number;
  page_size?: number;
}

export interface RecipientFilters {
  search?: string;
  send_status?: string;
  page?: number;
  page_size?: number;
}

export interface AudiencePreview {
  total: number;
  tenants: number;
  sample: CampaignRecipient[];
}

export interface EmailPreview {
  html: string;
  text: string;
  icons: string[];
}

export interface EmailPreviewInput {
  subject: string;
  preheader: string;
  blocks: CampaignBlock[];
}
