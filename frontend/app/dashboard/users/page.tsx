"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { UserRecord } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Eye, UserX, UserCheck, Mail, KeyRound } from "lucide-react"

const roles = ["Principal", "Administrator", "Faculty", "Accountant"] as const
type Role = typeof roles[number]
const empty: Omit<UserRecord, "id"> = { name: "", email: "", role: "Faculty", department: "", status: "Active", lastLogin: "Never", linkedFacultyId: "" }

export default function UsersPage() {
  return <RoleGate allow={["Principal", "Administrator"]}><UsersInner /></RoleGate>
}

function UsersInner() {
  const { users, setUsers, departments, faculty, uid } = useData()
  const [q, setQ] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<UserRecord | null>(null)
  const [statusId, setStatusId] = React.useState<string | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<Omit<UserRecord, "id">>(empty)

  const filtered = users.filter((u) => {
    const facultyName = faculty.find((f) => f.id === u.linkedFacultyId)?.name ?? ""
    const hay = `${u.name} ${u.email} ${u.role} ${u.department} ${facultyName}`.toLowerCase()
    return (!q || hay.includes(q.toLowerCase())) && (roleFilter === "all" || u.role === roleFilter) && (statusFilter === "all" || u.status === statusFilter)
  })

  const set = (k: keyof Omit<UserRecord, "id">, v: string) => setForm((p) => ({ ...p, [k]: v }))
  function openAdd() { setEditing(null); setForm({ ...empty }); setOpen(true) }
  function openEdit(u: UserRecord) { setEditing(u); const { id, ...rest } = u; void id; setForm({ ...empty, ...rest, linkedFacultyId: rest.linkedFacultyId ?? "" }); setOpen(true) }

  function save() {
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    if (!name || !email || !form.role) { toast.error("Full name, email, and role are required."); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error("Enter a valid email address."); return }
    const emailExists = users.some((u) => u.email.toLowerCase() === email && u.id !== editing?.id)
    if (emailExists) { toast.error("A user with this email already exists."); return }
    if (form.role === "Principal") {
      const hasPrincipal = users.some((u) => u.role === "Principal" && u.id !== editing?.id)
      if (hasPrincipal) { toast.error("A Principal account already exists. Only one Principal is allowed in this demo."); return }
    }
    if (form.role === "Faculty" && !form.linkedFacultyId) { toast.error("Link a faculty profile for Faculty role users."); return }
    const linked = form.role === "Faculty" ? faculty.find((f) => f.id === form.linkedFacultyId) : undefined
    const payload: Omit<UserRecord, "id"> = {
      ...form,
      name,
      email,
      department: form.role === "Faculty" ? (linked?.department ?? form.department) : form.department.trim(),
      linkedFacultyId: form.role === "Faculty" ? form.linkedFacultyId : "",
      lastLogin: editing?.lastLogin ?? "Never",
    }
    if (editing) {
      setUsers((p) => p.map((u) => u.id === editing.id ? { ...editing, ...payload } : u))
      toast.success("User updated.")
    } else {
      setUsers((p) => [{ id: uid("usr"), ...payload }, ...p])
      toast.success("User created (invite mocked).")
    }
    setOpen(false)
  }

  function inviteUser(u: UserRecord) {
    if (u.status !== "Active") { toast.error("Activate the account before sending an invite."); return }
    toast.success(`Invite sent to ${u.email} (mock).`)
  }
  function resetAccess(u: UserRecord) {
    toast.success(`Password/access reset link sent to ${u.email} (mock).`)
  }
  const statusTarget = users.find((u) => u.id === statusId) ?? null
  const viewing = users.find((u) => u.id === viewId) ?? null
  const viewingFaculty = viewing?.linkedFacultyId ? faculty.find((f) => f.id === viewing.linkedFacultyId) : null

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="User Management" description="Manage ERP login users and role access (4 roles only)." actionLabel="Add User" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search users..." />
          <Select value={roleFilter} onValueChange={(v) => { if (v) setRoleFilter(v) }}>
            <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All roles</SelectItem>{roles.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { if (v) setStatusFilter(v) }}>
            <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All statuses</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent>
          </Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>User Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead className="hidden lg:table-cell">Linked Employee Record</TableHead><TableHead>Status</TableHead><TableHead className="hidden xl:table-cell">Last Active</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 ? <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No users found.</TableCell></TableRow> : filtered.map((u) => {
                const linked = u.linkedFacultyId ? faculty.find((f) => f.id === u.linkedFacultyId) : null
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.role}</TableCell>
                    <TableCell className="hidden md:table-cell">{u.department || "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{linked ? <span>{linked.name} <span className="text-muted-foreground">({linked.employeeId})</span></span> : "—"}</TableCell>
                    <TableCell><StatusBadge status={u.status} /></TableCell>
                    <TableCell className="hidden xl:table-cell">{u.lastLogin}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setViewId(u.id)}><Eye className="size-4" />View account info</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(u)}><Pencil className="size-4" />Edit role / details</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => inviteUser(u)}><Mail className="size-4" />Invite user</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => resetAccess(u)}><KeyRound className="size-4" />Reset access</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant={u.status === "Active" ? "destructive" : undefined} onClick={() => setStatusId(u.id)}>
                            {u.status === "Active" ? <><UserX className="size-4" />Deactivate</> : <><UserCheck className="size-4" />Reactivate</>}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "Edit User" : "Create User"}</DialogTitle><DialogDescription>ERP login users only. Roles: Principal, Administrator, Faculty, Accountant.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2"><Label>Full Name *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="space-y-2"><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Role *</Label>
                <Select value={form.role} onValueChange={(v) => { if (v) setForm((p) => ({ ...p, role: v as Role, linkedFacultyId: v === "Faculty" ? p.linkedFacultyId : "" })) }}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectGroup>{roles.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Account Status</Label>
                <Select value={form.status} onValueChange={(v) => { if (v) set("status", v) }}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label>Department {form.role === "Faculty" ? "(auto from linked faculty)" : ""}</Label>
              <Select value={form.department || undefined} onValueChange={(v) => { if (v) set("department", v) }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent><SelectGroup>{departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            {form.role === "Faculty" && (
              <div className="space-y-2"><Label>Linked Faculty Profile *</Label>
                <Select value={form.linkedFacultyId || undefined} onValueChange={(v) => {
                  if (!v) return
                  const f = faculty.find((x) => x.id === v)
                  setForm((p) => ({ ...p, linkedFacultyId: v, name: p.name || f?.name || "", email: p.email || f?.email || "", department: f?.department || p.department }))
                }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select faculty record" /></SelectTrigger>
                  <SelectContent><SelectGroup>{faculty.map((f) => <SelectItem key={f.id} value={f.id}>{f.name} ({f.employeeId})</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save changes" : "Create user"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewing} onOpenChange={(o) => { if (!o) setViewId(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          {viewing && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{viewing.name}</SheetTitle>
                <SheetDescription>{viewing.email}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-4 text-sm">
                <div className="grid gap-3">
                  <div><span className="text-muted-foreground">Role:</span> {viewing.role}</div>
                  <div><span className="text-muted-foreground">Department:</span> {viewing.department || "—"}</div>
                  <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={viewing.status} /></div>
                  <div><span className="text-muted-foreground">Last active:</span> {viewing.lastLogin}</div>
                  <div><span className="text-muted-foreground">Linked faculty record:</span> {viewingFaculty ? `${viewingFaculty.name} (${viewingFaculty.employeeId})` : "—"}</div>
                </div>
                <div className="flex flex-wrap gap-2 border-t pt-4">
                  <Button variant="outline" onClick={() => inviteUser(viewing)}><Mail className="size-4" />Invite user</Button>
                  <Button variant="outline" onClick={() => resetAccess(viewing)}><KeyRound className="size-4" />Reset access</Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!statusTarget} onOpenChange={(o) => { if (!o) setStatusId(null) }} title={statusTarget?.status === "Active" ? "Deactivate user?" : "Reactivate user?"} description={statusTarget?.status === "Active" ? "This will disable the account in this frontend demo state." : "This will reactivate the account in this frontend demo state."} confirmLabel={statusTarget?.status === "Active" ? "Deactivate" : "Reactivate"} onConfirm={() => { if (statusTarget) { const next = statusTarget.status === "Active" ? "Inactive" : "Active"; setUsers((p) => p.map((u) => u.id === statusTarget.id ? { ...u, status: next } : u)); toast.success(next === "Active" ? "User reactivated." : "User deactivated."); setStatusId(null) } }} />
    </div>
  )
}
