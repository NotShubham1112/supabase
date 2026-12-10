"use client"
import { useRole } from "@/components/erp/role-context"
import { PageHeader } from "@/components/erp/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AccountantSettingsPage() {
  const { role } = useRole()
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Accountant account and module settings." />
      <Card><CardHeader><CardTitle>Profile</CardTitle><CardDescription>Current session role (demo auth).</CardDescription></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
          <div><p className="text-muted-foreground">Role</p><p className="font-medium">{role}</p></div>
          <div><p className="text-muted-foreground">Module</p><p className="font-medium">Accountant Dashboard</p></div>
          <div><p className="text-muted-foreground">Access</p><p className="font-medium">Students, documents, fees, reports (UI-enforced in demo mode)</p></div>
          <div><p className="text-muted-foreground">Auth backend</p><p className="font-medium">Supabase env required for real auth/RBAC</p></div>
        </CardContent>
      </Card>
    </div>
  )
}
