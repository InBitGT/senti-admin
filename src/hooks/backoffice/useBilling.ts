import { paymentService, subscriptionService } from "@/src/service";
import { PaymentFilters, SubscriptionFilters } from "@/src/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useSubscriptions = (filters?: SubscriptionFilters) =>
  useQuery({
    queryKey: [...qk.subscriptions, filters ?? {}],
    queryFn: () => subscriptionService.list(filters),
  });

export const useSubscription = (id?: number) => {
  const qc = useQueryClient();
  const enabled = !!id;
  const sid = id as number;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.subscriptions });
    if (id) qc.invalidateQueries({ queryKey: qk.subscription(id) });
  };

  const detail = useQuery({ queryKey: qk.subscription(id ?? 0), queryFn: () => subscriptionService.detail(sid), enabled });
  const history = useQuery({ queryKey: [...qk.subscription(id ?? 0), "history"], queryFn: () => subscriptionService.history(sid), enabled });
  const addons = useQuery({
    queryKey: [...qk.subscription(id ?? 0), "addons"],
    queryFn: () => subscriptionService.addons(sid),
    enabled,
    refetchInterval: (q) => (q.state.data?.some((a) => a.addon_status === "pending") ? 3000 : false),
  });
  const usage = useQuery({ queryKey: [...qk.subscription(id ?? 0), "usage"], queryFn: () => subscriptionService.usage(sid), enabled });

  const sync = useMutation({ mutationFn: () => subscriptionService.sync(sid), onSuccess: refresh });
  const changePlanPreview = useMutation({ mutationFn: (planPriceId: number) => subscriptionService.changePlanPreview({ id: sid, planPriceId }) });
  const changePlan = useMutation({ mutationFn: (planPriceId: number) => subscriptionService.changePlan({ id: sid, planPriceId }), onSuccess: refresh });
  const pause = useMutation({ mutationFn: (resumesOn?: string) => subscriptionService.pause({ id: sid, resumesOn }), onSuccess: refresh });
  const resume = useMutation({ mutationFn: () => subscriptionService.resume(sid), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: (data: Parameters<typeof subscriptionService.cancel>[0]["data"]) => subscriptionService.cancel({ id: sid, data }), onSuccess: refresh });
  const addAddon = useMutation({ mutationFn: (v: { addonPriceId: number; quantity?: number }) => subscriptionService.addAddon({ id: sid, ...v }), onSuccess: refresh });
  const addonQuantity = useMutation({ mutationFn: (v: { addonId: number; quantity: number }) => subscriptionService.addonQuantity({ id: sid, ...v }), onSuccess: refresh });
  const removeAddon = useMutation({ mutationFn: (addonId: number) => subscriptionService.removeAddon({ id: sid, addonId }), onSuccess: refresh });

  return { detail, history, addons, usage, sync, changePlanPreview, changePlan, pause, resume, cancel, addAddon, addonQuantity, removeAddon };
};

export const usePayments = (filters?: PaymentFilters) =>
  useQuery({ queryKey: [...qk.payments, filters ?? {}], queryFn: () => paymentService.list(filters) });

export const usePayment = (id?: number) => {
  const qc = useQueryClient();
  const sid = id as number;
  const detail = useQuery({ queryKey: qk.payment(id ?? 0), queryFn: () => paymentService.get(sid), enabled: !!id });
  const refunds = useQuery({ queryKey: [...qk.payment(id ?? 0), "refunds"], queryFn: () => paymentService.refunds(sid), enabled: !!id });
  const refund = useMutation({
    mutationFn: (data: Parameters<typeof paymentService.refund>[0]["data"]) => paymentService.refund({ id: sid, data }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.payments });
      if (id) qc.invalidateQueries({ queryKey: qk.payment(id) });
    },
  });
  return { detail, refunds, refund };
};

export const useDisputes = (page = 1, pageSize = 20) =>
  useQuery({ queryKey: [...qk.disputes, page, pageSize], queryFn: () => paymentService.disputes(page, pageSize) });
