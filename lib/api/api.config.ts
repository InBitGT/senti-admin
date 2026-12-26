import { buildQuery, QueryValue } from "./query";

type Id = string | number;
type Query = Record<string, QueryValue>;

const BO = "backoffice-service/api";

export const ENDPOINT = {
  auth: {
    login: "auth-service/api/auth/staff/login",
    refreshToken: "auth-service/api/auth/staff/refresh",
    logout: "auth-service/api/auth/staff/logout",
  },
  businessType: {
    list: `${BO}/business-type`,
    byId: (id: Id) => `${BO}/business-type/${id}`,
    modules: (id: Id) => `${BO}/business-type/${id}/module`,
    moduleCatalog: (businessTypeId?: Id) =>
      `${BO}/module${buildQuery({ business_type_id: businessTypeId })}`,
  },
  staff: {
    list: `${BO}/staff`,
    byId: (id: Id) => `${BO}/staff/${id}`,
    resetPassword: (id: Id) => `${BO}/staff/${id}/reset-password`,
  },
  announcement: {
    list: (query?: Query) => `${BO}/announcement${buildQuery(query)}`,
    byId: (id: Id) => `${BO}/announcement/${id}`,
  },
  campaign: {
    list: (query?: Query) => `${BO}/email-campaign${buildQuery(query)}`,
    byId: (id: Id) => `${BO}/email-campaign/${id}`,
    duplicate: (id: Id) => `${BO}/email-campaign/${id}/duplicate`,
    preview: `${BO}/email-campaign/preview`,
    audience: `${BO}/email-campaign/audience`,
    test: (id: Id) => `${BO}/email-campaign/${id}/test`,
    send: (id: Id) => `${BO}/email-campaign/${id}/send`,
    refresh: (id: Id) => `${BO}/email-campaign/${id}/refresh`,
    recipients: (id: Id, query?: Query) => `${BO}/email-campaign/${id}/recipient${buildQuery(query)}`,
  },
  access: {
    menuModules: (query?: Query) => `${BO}/menu-module${buildQuery(query)}`,
    menuModule: (id: Id) => `${BO}/menu-module/${id}`,
    permissions: `${BO}/permission`,
    roles: (query?: Query) => `${BO}/role${buildQuery(query)}`,
    role: (id: Id) => `${BO}/role/${id}`,
    roleModules: (id: Id) => `${BO}/role/${id}/module`,
  },
  tenant: {
    list: `${BO}/tenant`,
    byId: (id: Id) => `${BO}/tenant/${id}`,
    members: (id: Id) => `${BO}/tenant/${id}/member`,
    migrationStatus: `${BO}/tenant/migration-status`,
    bulkBusinessType: `${BO}/tenant/business-type`,
    assignOwner: (id: Id) => `${BO}/tenant/${id}/assign-owner`,
    deleteData: (id: Id) => `${BO}/tenant/${id}/delete-data`,
    deletions: `${BO}/tenant-deletion`,
  },
  plan: {
    list: (query?: Query) => `${BO}/plan-catalog${buildQuery(query)}`,
    create: `${BO}/plan-catalog`,
    byId: (id: Id) => `${BO}/plan-catalog/${id}`,
    remove: (id: Id) => `${BO}/plan/${id}`,
    prices: (id: Id) => `${BO}/plan/${id}/price`,
    limits: (id: Id) => `${BO}/plan/${id}/limit`,
    businessTypes: (id: Id) => `${BO}/plan/${id}/business-type`,
    addons: (id: Id) => `${BO}/plan/${id}/addon`,
    modules: (id: Id) => `${BO}/plan/${id}/module`,
  },
  planPrice: {
    byId: (id: Id) => `${BO}/plan-price/${id}`,
    sync: (id: Id) => `${BO}/plan-price/${id}/sync`,
    archive: (id: Id) => `${BO}/plan-price/${id}/archive`,
    syncPending: `${BO}/plan-price/sync-pending`,
  },
  addon: {
    list: (query?: Query) => `${BO}/addon${buildQuery(query)}`,
    create: `${BO}/addon`,
    byId: (id: Id) => `${BO}/addon/${id}`,
    prices: (id: Id) => `${BO}/addon/${id}/price`,
    priceSync: (id: Id) => `${BO}/addon-price/${id}/sync`,
    priceArchive: (id: Id) => `${BO}/addon-price/${id}/archive`,
  },
  subscription: {
    list: (query?: Query) => `${BO}/suscription/list${buildQuery(query)}`,
    detail: (id: Id) => `${BO}/suscription/${id}/detail`,
    history: (id: Id) => `${BO}/suscription/${id}/history`,
    sync: (id: Id) => `${BO}/suscription/${id}/sync`,
    changePlanPreview: (id: Id) => `${BO}/suscription/${id}/change-plan/preview`,
    changePlan: (id: Id) => `${BO}/suscription/${id}/change-plan`,
    pause: (id: Id) => `${BO}/suscription/${id}/pause`,
    resume: (id: Id) => `${BO}/suscription/${id}/resume`,
    cancel: (id: Id) => `${BO}/suscription/${id}/cancel`,
    addons: (id: Id) => `${BO}/suscription/${id}/addon`,
    addonQuantity: (id: Id, addonId: Id) => `${BO}/suscription/${id}/addon/${addonId}/quantity`,
    addonRemove: (id: Id, addonId: Id) => `${BO}/suscription/${id}/addon/${addonId}/remove`,
    usage: (id: Id) => `${BO}/suscription/${id}/usage`,
  },
  payment: {
    list: (query?: Query) => `${BO}/payment${buildQuery(query)}`,
    byId: (id: Id) => `${BO}/payment/${id}`,
    refunds: (id: Id) => `${BO}/payment/${id}/refund`,
    disputes: (query?: Query) => `${BO}/dispute${buildQuery(query)}`,
    billingCustomers: (query?: Query) => `${BO}/billing-customer${buildQuery(query)}`,
  },
  webhook: {
    list: (query?: Query) => `${BO}/webhook-event${buildQuery(query)}`,
    byId: (id: Id) => `${BO}/webhook-event/${id}`,
    reprocess: (id: Id) => `${BO}/webhook-event/${id}/reprocess`,
    alerts: `${BO}/webhook-event-alert`,
  },
  health: {
    recurrente: (ping?: boolean) => `${BO}/health/recurrente${buildQuery({ ping: ping ? "true" : undefined })}`,
  },
};
