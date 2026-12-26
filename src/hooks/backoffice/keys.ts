type Id = number | undefined;

const resource = <const N extends string, const P extends readonly string[] = []>(name: N, parts?: P) => {
  void parts;
  const all = ["bo", name] as const;
  const detail = (id: Id) => [...all, "detail", id ?? 0] as const;
  return {
    all,
    lists: () => [...all, "list"] as const,
    list: <F extends object>(filters?: F) => [...all, "list", filters ?? {}] as const,
    detail,
    part: (id: Id, part: P[number]) => [...detail(id), part] as const,
  };
};

export const qk = {
  businessTypes: resource("business-types", ["modules"]),
  modules: resource("modules"),
  plans: resource("plans", ["modules"]),
  addons: resource("addons"),
  subscriptions: resource("subscriptions", ["history", "addons", "usage"]),
  payments: resource("payments", ["refunds"]),
  disputes: resource("disputes"),
  billingCustomers: resource("billing-customers"),
  tenants: {
    ...resource("tenants", ["members"]),
    migrationStatus: () => ["bo", "tenants", "migration-status"] as const,
  },
  deletions: resource("deletions"),
  webhooks: resource("webhooks"),
  menuModules: resource("menu-modules"),
  permissions: resource("permissions"),
  roles: resource("roles", ["modules"]),
  staff: resource("staff"),
  campaigns: resource("campaigns", ["recipients"]),
  announcements: resource("announcements"),
  operations: {
    all: ["bo", "operations"] as const,
    alerts: () => ["bo", "operations", "alerts"] as const,
    health: () => ["bo", "operations", "health"] as const,
  },
};
