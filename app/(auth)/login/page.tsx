import { Skeleton } from "@/components/ui/skeleton";
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión · Senti Admin",
};

function LoginFormFallback() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="mt-2 h-10" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-[400px] rounded-2xl border bg-background px-7 py-8 shadow-sm">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <Image src="/senti_brand.png" alt="Senti" width={48} height={48} priority />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Senti Admin</h1>
            <p className="text-sm text-muted-foreground">Inicia sesión para administrar la plataforma</p>
          </div>
        </div>
        <Suspense fallback={<LoginFormFallback />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
