import { get, post } from "@/apis";
import { ENDPOINT } from "@/lib";
import {
  BillingCustomer,
  BillingCustomerFilters,
  CancelInput,
  ChangePlanPreview,
  Dispute,
  Paginated,
  Payment,
  PaymentFilters,
  Refund,
  RefundInput,
  Subscription,
  SubscriptionAddon,
  SubscriptionDetail,
  SubscriptionFilters,
  SubscriptionHistory,
  UsageItem,
} from "@/src/types";
import { unwrap, withActor } from "./helpers";

export const subscriptionService = {
  list: async (filters?: SubscriptionFilters) =>
    unwrap(await get<Paginated<Subscription>>(ENDPOINT.subscription.list({ ...filters }))),
  detail: async (id: number) => unwrap(await get<SubscriptionDetail>(ENDPOINT.subscription.detail(id))),
  history: async (id: number) =>
    unwrap(await get<SubscriptionHistory[]>(ENDPOINT.subscription.history(id))) ?? [],
  sync: async (id: number) =>
    unwrap(await post<SubscriptionDetail, Record<string, never>>(ENDPOINT.subscription.sync(id), {})),
  changePlanPreview: async ({ id, planPriceId }: { id: number; planPriceId: number }) =>
    unwrap(await post<ChangePlanPreview, object>(ENDPOINT.subscription.changePlanPreview(id), withActor({ plan_price_id: planPriceId }))),
  changePlan: async ({ id, planPriceId }: { id: number; planPriceId: number }) =>
    unwrap(await post<SubscriptionDetail, object>(ENDPOINT.subscription.changePlan(id), withActor({ plan_price_id: planPriceId }))),
  pause: async ({ id, resumesOn }: { id: number; resumesOn?: string }) =>
    unwrap(await post<SubscriptionDetail, object>(ENDPOINT.subscription.pause(id), withActor(resumesOn ? { resumes_on: resumesOn } : {}))),
  resume: async (id: number) =>
    unwrap(await post<SubscriptionDetail, object>(ENDPOINT.subscription.resume(id), withActor({}))),
  cancel: async ({ id, data }: { id: number; data: CancelInput }) =>
    unwrap(await post<SubscriptionDetail, object>(ENDPOINT.subscription.cancel(id), withActor(data))),
  addons: async (id: number) =>
    unwrap(await get<SubscriptionAddon[]>(ENDPOINT.subscription.addons(id))) ?? [],
  addAddon: async ({ id, addonPriceId, quantity = 1 }: { id: number; addonPriceId: number; quantity?: number }) =>
    unwrap(await post<SubscriptionAddon, object>(ENDPOINT.subscription.addons(id), withActor({ addon_price_id: addonPriceId, quantity })), ["201"]),
  addonQuantity: async ({ id, addonId, quantity }: { id: number; addonId: number; quantity: number }) =>
    unwrap(await post<SubscriptionAddon, object>(ENDPOINT.subscription.addonQuantity(id, addonId), withActor({ quantity }))),
  removeAddon: async ({ id, addonId }: { id: number; addonId: number }) =>
    unwrap(await post<SubscriptionAddon, object>(ENDPOINT.subscription.addonRemove(id, addonId), withActor({}))),
  usage: async (id: number) => unwrap(await get<UsageItem[]>(ENDPOINT.subscription.usage(id))) ?? [],
};

export const paymentService = {
  list: async (filters?: PaymentFilters) =>
    unwrap(await get<Paginated<Payment>>(ENDPOINT.payment.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<Payment>(ENDPOINT.payment.byId(id))),
  refunds: async (id: number) => unwrap(await get<Refund[]>(ENDPOINT.payment.refunds(id))) ?? [],
  refund: async ({ id, data }: { id: number; data: RefundInput }) =>
    unwrap(await post<{ refund: Refund; payment: Payment }, object>(ENDPOINT.payment.refunds(id), withActor(data)), ["201"]),
  disputes: async (page = 1, pageSize = 20) =>
    unwrap(await get<Paginated<Dispute>>(ENDPOINT.payment.disputes({ page, page_size: pageSize }))),
  billingCustomers: async (filters?: BillingCustomerFilters) =>
    unwrap(await get<Paginated<BillingCustomer>>(ENDPOINT.payment.billingCustomers({ ...filters }))),
};
