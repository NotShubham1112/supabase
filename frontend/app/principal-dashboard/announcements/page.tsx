"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Announcement } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { useRole } from "@/components/erp/role-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Eye, Archive, Trash2, Megaphone, Send, FileText } from "lucide-react"

const categories = ["Academic", "Examination", "Fee", "Event", "Holiday", "General", "Administrative"] as const
const priorities = ["Normal", "Important", "Urgent"] as const
const audiences = ["All", "Students", "Faculty", "Staff"] as const
const statuses = ["Draft", "Published", "Archived"] as const

type FormState = Omit<Announcement, "id">

const empty: FormState = {
  title: "",
  body: "",
  category: "General",
  priority: "Normal",
  audience: "All",
  department: "All",
  departmentId: "",
  targetDepartment: "All",
  publishDate: "",
  expiryDate: "",
  status: "Draft",
  attachmentName: "",
  createdBy: "",
}

function effectiveStatus(a: Announcement, today: string) {
  if (a.status === "Archived") return "Archived"
  if (a.status === "Draft") return "Draft"
  if (a.expiryDate && today && a.expiryDate < today) return "Expired"
  return "Published"
}

function formatDate(v?: string) {
  if (!v) return "—"
  return v
}

export default function AnnouncementsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}>
      <AnnouncementsInner />
    </RoleGate>
  )
}

function AnnouncementsInner() {
  const { role } = useRole()
  const { announcements, setAnnouncements, departments, uid } = useData()
  const canManage = role === "Principal" || role === "Administrator" || role === "Faculty"

  const [q, setQ] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [audienceFilter, setAudienceFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Announcement | null>(null)
  const [view, setView] = React.useState<Announcement | null>(null)
  const [deleteId, setDeleteId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<FormState>(empty)
  const today = React.useSyncExternalStore(
    () => () => {},
    () => new Date().toISOString().slice(0, 10),
    () => ""
  )

  const rows = React.useMemo(() => {
    return announcements
      .map((a) => ({ ...a, computedStatus: effectiveStatus(a, today) }))
      .filter((a) => {
        const hay = `${a.title} ${a.body} ${a.category ?? ""} ${a.audience} ${a.department} ${a.targetDepartment ?? ""} ${a.createdBy ?? ""}`.toLowerCase()
        const qOk = !q || hay.includes(q.toLowerCase())
        const cOk = categoryFilter === "all" || (a.category ?? "General") === categoryFilter
        const sOk = statusFilter === "all" || a.computedStatus === statusFilter
        const aOk = audienceFilter === "all" || a.audience === audienceFilter
        return qOk && cOk && sOk && aOk
      })
      .sort((a, b) => (b.publishDate || "").localeCompare(a.publishDate || "") || a.title.localeCompare(b.title))
  }, [announcements, today, q, categoryFilter, statusFilter, audienceFilter])

  const total = announcements.length
  const published = announcements.filter((a) => effectiveStatus(a, today) === "Published").length
  const drafts = announcements.filter((a) => effectiveStatus(a, today) === "Draft").length
  const expired = announcements.filter((a) => effectiveStatus(a, today) === "Expired").length

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }))

  function openAdd() {
    if (!canManage) return
    setEditing(null)
    setForm({ ...empty, publishDate: today || "", createdBy: role === "Faculty" ? "Faculty User" : role === "Principal" ? "Principal" : "Admin Office" })
    setOpen(true)
  }

  function openEdit(a: Announcement) {
    if (!canManage) return
    setEditing(a)
    const { id, ...rest } = a
    void id
    setForm({
      ...empty,
      ...rest,
      category: rest.category ?? "General",
      priority: rest.priority ?? "Normal",
      targetDepartment: rest.targetDepartment ?? rest.department ?? "All",
      department: rest.department ?? "All",
      departmentId: rest.departmentId ?? "",
      attachmentName: rest.attachmentName ?? "",
      createdBy: rest.createdBy ?? "",
    })
    setOpen(true)
  }

  function validate(next: FormState) {
    if (!next.title.trim()) return "Title is required."
    if (!next.body.trim()) return "Description/body is required."
    if (!next.category) return "Category is required."
    if (!next.priority) return "Priority is required."
    if (!next.audience) return "Target audience is required."
    if (!next.publishDate) return "Publish date is required."
    if (!next.expiryDate) return "Expiry date is required."
    if (next.expiryDate < next.publishDate) return "Expiry date cannot be before publish date."
    if (next.status === "Published" && next.expiryDate < today) return "Cannot publish an announcement with an expiry date in the past."
    return null
  }

  function save(statusOverride?: "Draft" | "Published") {
    const next: FormState = {
      ...form,
      title: form.title.trim(),
      body: form.body.trim(),
      category: form.category ?? "General",
      priority: form.priority ?? "Normal",
      department: form.targetDepartment === "All" ? "All" : (form.targetDepartment ?? "All"),
      targetDepartment: form.targetDepartment ?? "All",
      departmentId: form.targetDepartment === "All" ? "" : (departments.find((d) => d.name === form.targetDepartment)?.id ?? form.departmentId ?? ""),
      attachmentName: form.attachmentName?.trim() || "",
      createdBy: form.createdBy?.trim() || (role === "Faculty" ? "Faculty User" : role === "Principal" ? "Principal" : "Admin Office"),
      status: statusOverride ?? form.status,
    }
    const err = validate(next)
    if (err) { toast.error(err); return }

    if (editing) {
      setAnnouncements((prev) => prev.map((a) => a.id === editing.id ? { ...editing, ...next } : a))
      toast.success(statusOverride === "Published" ? "Announcement published." : "Announcement updated.")
    } else {
      setAnnouncements((prev) => [{ id: uid("an"), ...next }, ...prev])
      toast.success(statusOverride === "Published" ? "Announcement published." : statusOverride === "Draft" ? "Announcement saved as draft." : "Announcement created.")
    }
    setOpen(false)
  }

  function publishNow(a: Announcement) {
    if (!canManage) return
    if (effectiveStatus(a, today) === "Expired") { toast.error("Expired announcements cannot be published. Update the expiry date first."); return }
    if (!a.publishDate || !a.expiryDate) { toast.error("Publish and expiry dates are required before publishing."); return }
    setAnnouncements((prev) => prev.map((x) => x.id === a.id ? { ...x, status: "Published" } : x))
    toast.success("Announcement published.")
  }

  function archive(a: Announcement) {
    if (!canManage) return
    setAnnouncements((prev) => prev.map((x) => x.id === a.id ? { ...x, status: "Archived" } : x))
    toast.success("Announcement archived.")
  }

  const deleteTarget = announcements.find((a) => a.id === deleteId) ?? null

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Announcements"
        description="Create and manage institution notices, circulars, and audience-targeted announcements."
        actionLabel={canManage ? "Create Announcement" : undefined}
        onAction={canManage ? openAdd : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Announcements" value={total} icon={Megaphone} note="All records in mock store" />
        <StatCard title="Published" value={published} icon={Send} note="Visible by status/date" />
        <StatCard title="Drafts" value={drafts} icon={FileText} note="Not published yet" />
        <StatCard title="Expired" value={expired} icon={Archive} note="Past expiry date" />
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput value={q} onChange={setQ} placeholder="Search announcements..." />
            <Select value={categoryFilter} onValueChange={(v) => { if (v) setCategoryFilter(v) }}>
              <SelectTrigger className="w-full lg:w-[180px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => { if (v) setStatusFilter(v) }}>
              <SelectTrigger className="w-full lg:w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Published">Published</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Expired">Expired</SelectItem>
                <SelectItem value="Archived">Archived</SelectItem>
              </SelectGroup></SelectContent>
            </Select>
            <Select value={audienceFilter} onValueChange={(v) => { if (v) setAudienceFilter(v) }}>
              <SelectTrigger className="w-full lg:w-[160px]"><SelectValue placeholder="Audience" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All audiences</SelectItem>
                {audiences.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground lg:ml-auto">{rows.length} record(s)</div>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead>Audience</TableHead>
                  <TableHead className="hidden lg:table-cell">Publish Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No announcements found.</TableCell></TableRow>
                ) : rows.map((a) => {
                  const s = a.computedStatus
                  const canDelete = canManage && a.status === "Draft"
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium">{a.title}</div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="md:hidden">{a.category ?? "General"}</span>
                            <span className="inline-flex items-center gap-1">Priority: <StatusBadge status={a.priority ?? "Normal"} /></span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{a.category ?? "General"}</TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <div>{a.audience}</div>
                          <div className="text-xs text-muted-foreground">{a.targetDepartment && a.targetDepartment !== "All" ? a.targetDepartment : "All departments"}</div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{formatDate(a.publishDate)}</TableCell>
                      <TableCell><StatusBadge status={s} /></TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setView(a)}><Eye className="size-4" />View details</DropdownMenuItem>
                            {canManage && <DropdownMenuItem onClick={() => openEdit(a)}><Pencil className="size-4" />Edit</DropdownMenuItem>}
                            {canManage && a.status === "Draft" && <DropdownMenuItem onClick={() => publishNow(a)}><Send className="size-4" />Publish</DropdownMenuItem>}
                            {canManage && a.status !== "Archived" && <DropdownMenuItem onClick={() => archive(a)}><Archive className="size-4" />Archive</DropdownMenuItem>}
                            {canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => setDeleteId(a.id)}><Trash2 className="size-4" />Delete draft</DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          {!canManage && <p className="text-xs text-muted-foreground">View-only access. Principal, Administrator, and Faculty can create or manage announcements.</p>}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Announcement" : "Create Announcement"}</DialogTitle>
            <DialogDescription>Draft or publish notices. &quot;Students&quot; audience is allowed as a notice-board target even without student ERP accounts.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Announcement title" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description / Body *</Label>
              <Textarea value={form.body} onChange={(e) => set("body", e.target.value)} rows={5} placeholder="Write the notice details..." />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select value={form.category ?? "General"} onValueChange={(v) => { if (v) set("category", v as Announcement["category"]) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority *</Label>
              <Select value={form.priority ?? "Normal"} onValueChange={(v) => { if (v) set("priority", v as Announcement["priority"]) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{priorities.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target Audience *</Label>
              <Select value={form.audience} onValueChange={(v) => { if (v) set("audience", v as Announcement["audience"]) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{audiences.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target Department</Label>
              <Select value={form.targetDepartment ?? "All"} onValueChange={(v) => { if (v) set("targetDepartment", v) }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="All departments" /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="All">All departments</SelectItem>
                  {departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Publish Date *</Label>
              <Input type="date" value={form.publishDate} onChange={(e) => set("publishDate", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date *</Label>
              <Input type="date" value={form.expiryDate} onChange={(e) => set("expiryDate", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Attachment (mock filename)</Label>
              <Input value={form.attachmentName ?? ""} onChange={(e) => set("attachmentName", e.target.value)} placeholder="notice.pdf" />
            </div>
            <div className="space-y-2">
              <Label>Created By</Label>
              <Input value={form.createdBy ?? ""} onChange={(e) => set("createdBy", e.target.value)} placeholder="Name / office" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Status Action</Label>
              <Select value={form.status} onValueChange={(v) => { if (v === "Draft" || v === "Published" || v === "Archived") set("status", v) }}>
                <SelectTrigger className="w-full sm:w-[220px]"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Use Draft to save without publishing, or Published to make it active (when not expired).</p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => save("Draft")}>Save as Draft</Button>
              <Button onClick={() => save("Published")}>Publish</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!view} onOpenChange={(o) => { if (!o) setView(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {view && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{view.title}</SheetTitle>
                <SheetDescription>{view.category ?? "General"} • {view.audience} audience</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-4 text-sm">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={effectiveStatus(view, today)} />
                  <StatusBadge status={view.priority ?? "Normal"} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><p className="text-muted-foreground">Category</p><p className="font-medium">{view.category ?? "General"}</p></div>
                  <div><p className="text-muted-foreground">Priority</p><p className="font-medium">{view.priority ?? "Normal"}</p></div>
                  <div><p className="text-muted-foreground">Audience</p><p className="font-medium">{view.audience}</p></div>
                  <div><p className="text-muted-foreground">Target Department</p><p className="font-medium">{view.targetDepartment ?? view.department ?? "All"}</p></div>
                  <div><p className="text-muted-foreground">Publish Date</p><p className="font-medium">{formatDate(view.publishDate)}</p></div>
                  <div><p className="text-muted-foreground">Expiry Date</p><p className="font-medium">{formatDate(view.expiryDate)}</p></div>
                  <div><p className="text-muted-foreground">Attachment</p><p className="font-medium">{view.attachmentName || "—"}</p></div>
                  <div><p className="text-muted-foreground">Created By</p><p className="font-medium">{view.createdBy || "—"}</p></div>
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground">Body</p>
                  <div className="rounded-md border bg-muted/20 p-3 leading-6 whitespace-pre-wrap">{view.body}</div>
                </div>
                {canManage && (
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Button variant="outline" onClick={() => { setView(null); openEdit(view) }}><Pencil className="size-4" />Edit</Button>
                    {view.status === "Draft" && <Button onClick={() => { publishNow(view); setView((p) => p?.id === view.id ? { ...p, status: "Published" } : p) }}><Send className="size-4" />Publish</Button>}
                    {view.status !== "Archived" && <Button variant="secondary" onClick={() => { archive(view); setView((p) => p?.id === view.id ? { ...p, status: "Archived" } : p) }}><Archive className="size-4" />Archive</Button>}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteId(null) }}
        title="Delete draft announcement?"
        description={deleteTarget ? `This will permanently remove "${deleteTarget.title}" from the mock store. Published/expired announcements should be archived instead.` : "This will remove the draft."}
        confirmLabel="Delete draft"
        onConfirm={() => {
          if (!deleteTarget) return
          if (deleteTarget.status !== "Draft") { toast.error("Only draft announcements can be deleted."); setDeleteId(null); return }
          setAnnouncements((prev) => prev.filter((a) => a.id !== deleteTarget.id))
          toast.success("Draft announcement deleted.")
          setDeleteId(null)
        }}
      />
    </div>
  )
}

function StatCard({ title, value, icon: Icon, note }: { title: string; value: number; icon: React.ComponentType<{ className?: string }>; note: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{note}</p>
      </CardContent>
    </Card>
  )
}
