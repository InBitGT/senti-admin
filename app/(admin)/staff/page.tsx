"use client";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { notify } from "@/components/common/mutation";
import { EmptyState, Field, PageHeader, QueryView } from "@/components/common/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { useSession, useStaff } from "@/src/hooks";
import type { StaffCreateInput, StaffUser } from "@/src/types";
import { CopyIcon, KeyRoundIcon, PencilIcon, PlusIcon, PowerIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/common/toaster";

const MIN_PASSWORD = 10;

const ROLE_LABELS: Record<StaffUser["role"], string> = {
  admin: "Administrador",
  support: "Soporte",
};

const ROLE_HINTS: Record<StaffUser["role"], string> = {
  admin: "Acceso completo, incluido gestionar el equipo.",
  support: "Acceso al backoffice sin poder gestionar el equipo.",
};

const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*";
  const values = crypto.getRandomValues(new Uint32Array(14));
  return Array.from(values, (v) => chars[v % chars.length]).join("");
};

const copy = async (text: string) => {
  await navigator.clipboard.writeText(text);
  toast.success("Copiado al portapapeles");
};

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field
      label="Contraseña temporal"
      hint={`Mínimo ${MIN_PASSWORD} caracteres. Compártela por un canal seguro; la persona puede cambiarla después.`}
      error={value && value.length < MIN_PASSWORD ? `Faltan ${MIN_PASSWORD - value.length} caracteres` : undefined}
    >
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" autoComplete="new-password" />
        <Button type="button" variant="outline" size="icon" onClick={() => onChange(generatePassword())} aria-label="Generar">
          <RefreshCwIcon />
        </Button>
        <Button type="button" variant="outline" size="icon" disabled={!value} onClick={() => copy(value)} aria-label="Copiar">
          <CopyIcon />
        </Button>
      </div>
    </Field>
  );
}

function CreateStaffDialog({ onClose }: { onClose: () => void }) {
  const { create } = useStaff(false);
  const [form, setForm] = useState<StaffCreateInput>({
    full_name: "",
    email: "",
    role: "support",
    password: generatePassword(),
  });
  const valid =
    form.full_name.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && form.password.length >= MIN_PASSWORD;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Agregar al equipo" description="La persona podrá entrar a este backoffice con su correo y la contraseña temporal.">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          create.mutate(
            { ...form, full_name: form.full_name.trim(), email: form.email.trim().toLowerCase() },
            notify(`${form.full_name.trim()} agregado al equipo`, onClose),
          );
        }}
      >
        <Field label="Nombre completo">
          <Input value={form.full_name} maxLength={150} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
        </Field>
        <Field label="Correo">
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="soporte@senti.app" required />
        </Field>
        <Field label="Rol" hint={ROLE_HINTS[form.role]}>
          <NativeSelect value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffUser["role"] })}>
            <option value="support">{ROLE_LABELS.support}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </NativeSelect>
        </Field>
        <PasswordField value={form.password} onChange={(password) => setForm({ ...form, password })} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!valid || create.isPending}>
            {create.isPending && <Spinner />}
            Agregar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function EditStaffDialog({ staff, isSelf, onClose }: { staff: StaffUser; isSelf: boolean; onClose: () => void }) {
  const { update } = useStaff(false);
  const [fullName, setFullName] = useState(staff.full_name);
  const [role, setRole] = useState(staff.role);
  const changed = fullName.trim() !== staff.full_name || role !== staff.role;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={`Editar a ${staff.full_name}`} description={staff.email}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!fullName.trim() || !changed) return;
          update.mutate(
            { id: staff.id, data: { full_name: fullName.trim(), ...(role !== staff.role ? { role } : {}) } },
            notify("Cambios guardados", onClose),
          );
        }}
      >
        <Field label="Nombre completo">
          <Input value={fullName} maxLength={150} onChange={(e) => setFullName(e.target.value)} required />
        </Field>
        <Field label="Rol" hint={isSelf ? "No puedes cambiar tu propio rol." : ROLE_HINTS[role]}>
          <NativeSelect value={role} disabled={isSelf} onChange={(e) => setRole(e.target.value as StaffUser["role"])}>
            <option value="support">{ROLE_LABELS.support}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </NativeSelect>
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!fullName.trim() || !changed || update.isPending}>
            {update.isPending && <Spinner />}
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({ staff, onClose }: { staff: StaffUser; onClose: () => void }) {
  const { resetPassword } = useStaff(false);
  const [password, setPassword] = useState(generatePassword);

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Restablecer contraseña de ${staff.full_name}`}
      description="Su contraseña actual dejará de funcionar."
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (password.length < MIN_PASSWORD) return;
          resetPassword.mutate({ id: staff.id, password }, notify("Contraseña restablecida. Recuerda compartirla.", onClose));
        }}
      >
        <PasswordField value={password} onChange={setPassword} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={password.length < MIN_PASSWORD || resetPassword.isPending}>
            {resetPassword.isPending && <Spinner />}
            Restablecer
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default function StaffPage() {
  const { claims } = useSession();
  const isAdmin = claims?.role === "admin";
  const { list, update } = useStaff(isAdmin);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [resetting, setResetting] = useState<StaffUser | null>(null);
  const [toggling, setToggling] = useState<StaffUser | null>(null);

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Equipo de soporte" />
        <Card>
          <EmptyState message="Solo un administrador puede gestionar el equipo." />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Equipo de soporte"
        description="Personas con acceso a este backoffice. Los administradores pueden agregar y gestionar al resto del equipo."
        actions={
          <Button onClick={() => setCreating(true)}>
            <PlusIcon /> Agregar persona
          </Button>
        }
      />

      <Card className="py-0">
        <QueryView query={list} isEmpty={(d) => d.length === 0} emptyMessage="Aún no hay nadie en el equipo">
          {(rows) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Agregado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...rows]
                  .sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.full_name.localeCompare(b.full_name))
                  .map((u) => {
                    const isSelf = u.id === claims?.sub;
                    return (
                      <TableRow key={u.id} className={u.is_active ? undefined : "opacity-60"}>
                        <TableCell className="font-medium">
                          {u.full_name}
                          {isSelf && (
                            <Badge variant="outline" className="ml-2">
                              Tú
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          <Badge variant={u.role === "admin" ? "info" : "secondary"}>{ROLE_LABELS[u.role]}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={u.is_active ? "success" : "danger"}>{u.is_active ? "Activo" : "Inactivo"}</Badge>
                        </TableCell>
                        <TableCell>{formatDate(u.created_at)}</TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(u)} aria-label="Editar">
                              <PencilIcon />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setResetting(u)} aria-label="Restablecer contraseña">
                              <KeyRoundIcon />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={isSelf}
                              title={isSelf ? "No puedes desactivarte" : undefined}
                              onClick={() => setToggling(u)}
                              aria-label={u.is_active ? "Desactivar" : "Activar"}
                            >
                              <PowerIcon className={u.is_active ? "text-red-600" : "text-emerald-600"} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          )}
        </QueryView>
      </Card>

      {creating && <CreateStaffDialog onClose={() => setCreating(false)} />}
      {editing && <EditStaffDialog staff={editing} isSelf={editing.id === claims?.sub} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordDialog staff={resetting} onClose={() => setResetting(null)} />}
      {toggling && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setToggling(null)}
          title={toggling.is_active ? `Desactivar a ${toggling.full_name}` : `Activar a ${toggling.full_name}`}
          description={
            toggling.is_active
              ? "No podrá volver a entrar al backoffice hasta que lo actives de nuevo."
              : "Podrá volver a entrar con su contraseña actual."
          }
          confirmLabel={toggling.is_active ? "Desactivar" : "Activar"}
          destructive={toggling.is_active}
          pending={update.isPending}
          onConfirm={() =>
            update.mutate(
              { id: toggling.id, data: { is_active: !toggling.is_active } },
              notify(toggling.is_active ? "Acceso desactivado" : "Acceso activado", () => setToggling(null)),
            )
          }
        />
      )}
    </>
  );
}
