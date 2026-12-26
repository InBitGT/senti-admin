"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/skeleton";
import { useLogout, useSession } from "@/src/hooks";
import { cn } from "cn";
import {
  Building2Icon,
  CreditCardIcon,
  HeadsetIcon,
  FileTextIcon,
  LayersIcon,
  LayoutDashboardIcon,
  ListTreeIcon,
  LogOutIcon,
  MenuIcon,
  PuzzleIcon,
  RepeatIcon,
  ShieldAlertIcon,
  StoreIcon,
  Trash2Icon,
  UsersIcon,
  WebhookIcon,
  XIcon,
  MailIcon,
  MegaphoneIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean };

const NAV: { section: string | null; items: NavItem[] }[] = [
  { section: null, items: [{ href: "/dashboard", label: "Panel", icon: LayoutDashboardIcon }] },
  {
    section: "Catálogo",
    items: [
      { href: "/business-types", label: "Tipos de negocio", icon: StoreIcon },
      { href: "/plans", label: "Planes", icon: LayersIcon },
      { href: "/addons", label: "Add-ons", icon: PuzzleIcon },
    ],
  },
  {
    section: "Facturación",
    items: [
      { href: "/subscriptions", label: "Suscripciones", icon: RepeatIcon },
      { href: "/payments", label: "Pagos", icon: CreditCardIcon },
      { href: "/billing-customers", label: "Datos de facturación", icon: FileTextIcon },
      { href: "/disputes", label: "Disputas", icon: ShieldAlertIcon },
    ],
  },
  {
    section: "Operación",
    items: [
      { href: "/tenants", label: "Tenants", icon: Building2Icon },
      { href: "/campaigns", label: "Campañas de correo", icon: MailIcon },
      { href: "/announcements", label: "Anuncios en la app", icon: MegaphoneIcon },
      { href: "/webhooks", label: "Webhooks", icon: WebhookIcon },
      { href: "/deletions", label: "Eliminación de datos", icon: Trash2Icon },
    ],
  },
  {
    section: "Accesos",
    items: [
      { href: "/menu-modules", label: "Módulos del menú", icon: ListTreeIcon },
      { href: "/roles", label: "Tipos de usuario", icon: UsersIcon },
      { href: "/staff", label: "Equipo de soporte", icon: HeadsetIcon, adminOnly: true },
    ],
  },
];

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center text-muted-foreground">
      <Spinner className="size-6" />
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { claims } = useSession();
  const isAdmin = claims?.role === "admin";
  return (
    <nav className="flex flex-col gap-5 px-3 py-4">
      {NAV.map((group, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {group.section && (
            <span className="px-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {group.section}
            </span>
          )}
          {group.items.filter((item) => !item.adminOnly || isAdmin).map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  active && "bg-sidebar-accent font-medium text-sidebar-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex h-14 items-center gap-2 border-b px-5">
      <Image src="/senti_brand.png" alt="" width={24} height={24} />
      <span className="font-semibold tracking-tight">Senti Admin</span>
    </Link>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, isAuthenticated, claims } = useSession();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (ready && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [ready, isAuthenticated, pathname, router]);

  if (!ready || !isAuthenticated || !claims) return <FullScreenLoader />;

  const initials = (claims.full_name || claims.email || "?").slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <SidebarNav />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-sidebar shadow-lg">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <Button variant="ghost" size="icon-sm" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú">
                <XIcon />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
          >
            <MenuIcon />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="hidden flex-col items-end leading-tight sm:flex">
              <span className="text-sm font-medium">{claims.full_name}</span>
              <span className="text-xs text-muted-foreground">{claims.email}</span>
            </div>
            <div className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/login") })}
              disabled={logout.isPending}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              {logout.isPending ? <Spinner /> : <LogOutIcon />}
            </Button>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export { FullScreenLoader };
