"use client"

import { useActionState, useState } from "react"
import { signIn } from "@/lib/auth/actions"
import { ROLE_LABELS } from "@/lib/auth/roles"
import type { UserRoleCode } from "@/lib/types/erp"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

const ROLE_EMAIL: Record<UserRoleCode, string> = {
  SUPER_ADMIN: "superadmin@ybit.edu",
  PRINCIPAL: "principal@ybit.edu",
  ADMINISTRATOR: "admin@ybit.edu",
  FACULTY: "faculty@ybit.edu",
  ACCOUNTANT: "accounts@ybit.edu",
  EXAMINATION_OFFICER: "exams@ybit.edu",
  STUDENT: "student@ybit.edu",
}

export function LoginForm({ className, ...props }: React.ComponentProps<"form">) {
  const [state, action, pending] = useActionState(signIn, undefined)
  const [role, setRole] = useState<UserRoleCode>("PRINCIPAL")
  const [email, setEmail] = useState(ROLE_EMAIL.PRINCIPAL)

  return (
    <form action={action} className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Login to your account</h1>
          <p className="text-sm text-balance text-muted-foreground">Select role and sign in to continue.</p>
        </div>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="role">Role</FieldLabel>
          <Select value={role} onValueChange={(v) => { if (!v) return; const r = v as UserRoleCode; setRole(r); setEmail(ROLE_EMAIL[r]) }}>
            <SelectTrigger id="role" className="w-full"><SelectValue placeholder="Select role" /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {(Object.keys(ROLE_LABELS) as UserRoleCode[]).map((code) => (
                  <SelectItem key={code} value={code}>{ROLE_LABELS[code]}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@ybit.edu" required autoComplete="email" />
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
          </div>
          <Input id="password" name="password" type="password" required autoComplete="current-password" />
        </Field>
        <Field>
          <Button type="submit" disabled={pending}>{pending ? "Signing in..." : "Login"}</Button>
        </Field>
        <FieldSeparator>YBIT ERP</FieldSeparator>
        <Field>
          <FieldDescription className="text-center">Use your assigned college account.</FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
