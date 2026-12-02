"use client";

import { Field } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { useSession } from "@/src/hooks";
import { loginFn } from "@/src/service";
import { useMutation } from "@tanstack/react-query";
import { AlertCircleIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeNext(next: string | null): string {
  // Solo rutas internas para evitar open-redirects.
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { ready, isAuthenticated } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const login = useMutation({
    mutationFn: loginFn,
    onSuccess: () => router.replace(next),
  });

  useEffect(() => {
    if (ready && isAuthenticated && !login.isPending) router.replace(next);
  }, [ready, isAuthenticated, login.isPending, next, router]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "El correo es obligatorio.";
    else if (!EMAIL_RE.test(email.trim())) nextErrors.email = "Ingresa un correo válido.";
    if (!password) nextErrors.password = "La contraseña es obligatoria.";
    else if (password.length < 6) nextErrors.password = "Se requieren al menos 6 caracteres.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    login.mutate({ email: email.trim(), password });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {login.isError && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <span>No se pudo iniciar sesión. Verifica tus credenciales.</span>
        </div>
      )}

      <Field label="Correo electrónico" error={errors.email}>
        <Input
          type="email"
          name="email"
          autoComplete="email"
          autoFocus
          placeholder="correo@ejemplo.com"
          className="h-10"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!errors.email}
        />
      </Field>

      <Field label="Contraseña" error={errors.password}>
        <div className="relative">
          <Input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            className="h-10 pr-10"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? <EyeIcon className="size-4" /> : <EyeOffIcon className="size-4" />}
          </button>
        </div>
      </Field>

      <Button type="submit" size="lg" className="mt-2 h-10" disabled={login.isPending}>
        {login.isPending && <Spinner />}
        Iniciar sesión
      </Button>
    </form>
  );
}
