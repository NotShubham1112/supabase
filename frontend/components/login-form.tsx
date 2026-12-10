"use client"

import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRole } from "@/components/erp/role-context"
import { getDefaultRoute } from "@/lib/erp/navigation"
import type { Role } from "@/lib/mock-data/roles"
import * as React from "react"

export function LoginForm({ className, ...props }: React.ComponentProps<"form">) {
  const router = useRouter()
  const { role, setRole } = useRole()
  const [selected, setSelected] = React.useState<Role>(role || "Accountant")

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onSubmit={(e) => {
        e.preventDefault()
        setRole(selected)
        router.push(getDefaultRoute(selected))
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Login to your account</h1>
          <p className="text-sm text-balance text-muted-foreground">Select role and sign in to continue.</p>
        </div>
        <Field>
          <FieldLabel htmlFor="role">Role</FieldLabel>
          <Select value={selected} onValueChange={(v) => { if (v) setSelected(v as Role) }}>
            <SelectTrigger id="role" className="w-full"><SelectValue placeholder="Select role" /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="Principal">Principal</SelectItem>
                <SelectItem value="Administrator">Administrator</SelectItem>
                <SelectItem value="Faculty">Faculty</SelectItem>
                <SelectItem value="Accountant">Accountant</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" placeholder="accounts@ybit.edu" />
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <a href="#" className="ml-auto text-sm underline-offset-4 hover:underline">Forgot your password?</a>
          </div>
          <Input id="password" type="password" />
        </Field>
        <Field>
          <Button type="submit">Login</Button>
        </Field>
        <FieldSeparator>Demo access</FieldSeparator>
        <Field>
          <FieldDescription className="text-center">Auth backend not wired; role selection routes to the matching dashboard.</FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
