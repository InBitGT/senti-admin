import { AdminShell, FullScreenLoader } from "@/components/layout/admin-shell";
import { Suspense } from "react";

// La sesión vive en localStorage: todo el área privada se resuelve en el cliente.
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
