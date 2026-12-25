import { get, post, put, remove } from "@/apis";
import { ENDPOINT } from "@/lib";
import {
  AudiencePreview,
  Campaign,
  CampaignAudience,
  CampaignFilters,
  CampaignInput,
  CampaignRecipient,
  EmailPreview,
  EmailPreviewInput,
  Paginated,
  RecipientFilters,
} from "@/src/types";
import { unwrap } from "./helpers";

export const campaignService = {
  list: async (filters?: CampaignFilters) =>
    unwrap(await get<Paginated<Campaign>>(ENDPOINT.campaign.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<Campaign>(ENDPOINT.campaign.byId(id))),
  create: async (data: CampaignInput) =>
    unwrap(await post<Campaign, CampaignInput>(ENDPOINT.campaign.list(), data), ["201"]),
  update: async ({ id, data }: { id: number; data: CampaignInput }) =>
    unwrap(await put<Campaign, CampaignInput>(ENDPOINT.campaign.byId(id), data)),
  remove: async (id: number) => unwrap(await remove<null>(ENDPOINT.campaign.byId(id))),
  duplicate: async (id: number) =>
    unwrap(await post<Campaign, Record<string, never>>(ENDPOINT.campaign.duplicate(id), {}), ["201"]),
  preview: async (data: EmailPreviewInput) =>
    unwrap(await post<EmailPreview, EmailPreviewInput>(ENDPOINT.campaign.preview, data)),
  audience: async (data: CampaignAudience) =>
    unwrap(await post<AudiencePreview, CampaignAudience>(ENDPOINT.campaign.audience, data)),
  test: async ({ id, to }: { id: number; to: string[] }) =>
    unwrap(await post<{ sent: number }, { to: string[] }>(ENDPOINT.campaign.test(id), { to })),
  send: async (id: number) =>
    unwrap(await post<Campaign, Record<string, never>>(ENDPOINT.campaign.send(id), {}), ["202"]),
  refresh: async (id: number) =>
    unwrap(await post<Campaign, Record<string, never>>(ENDPOINT.campaign.refresh(id), {})),
  recipients: async ({ id, filters }: { id: number; filters?: RecipientFilters }) =>
    unwrap(await get<Paginated<CampaignRecipient>>(ENDPOINT.campaign.recipients(id, { ...filters }))),
};
