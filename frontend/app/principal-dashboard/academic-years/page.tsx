"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { AcademicYear } from "@/lib/mock-data"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Eye, CheckCircle2, XCircle } from "lucide-react"
import { RoleGate } from "@/components/erp/role-gate"

const empty: Omit<AcademicYear, "id"> = {
  name: "", startDate: "", endDate: "", isCurrent: false, status: "Upcoming",
  semesterStartOdd: "", semesterEndOdd: "", semesterStartEven: "", semesterEndEven: "",
  admissionPeriodStart: "", admissionPeriodEnd: "",
}

function displayStatus(y: AcademicYear, today: string) {
  if (y.isCurrent || y.status === "Active") return "Active"
  if (y.status === "Completed") return "Completed"
  if (y.status === "Inactive") return "Inactive"
  if (today) {
    if (y.startDate > today) return "Upcoming"
    if (y.endDate < today) return "Completed"
  }
  return y.status || "Inactive"
}

export default function AcademicYearsPage() {
  return <RoleGate allow={["Principal","Administrator"]}><AcademicYearsInner /></RoleGate>
}

function useToday() {
  return React.useSyncExternalStore(
    () => () => {},
    () => new Date().toISOString().slice(0, 10),
    () => ""
  )
}

function AcademicYearsInner() {
  const { academicYears, setAcademicYears, students, uid } = useData()
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<AcademicYear | null>(null)
  const [view, setView] = React.useState<AcademicYear | null>(null)
  const [form, setForm] = React.useState(empty)
  const today = useToday()

  const rows = [...academicYears].sort((a,b) => b.startDate.localeCompare(a.startDate))
  const set = (k: keyof typeof empty, v: string | boolean) => setForm((p) => ({ ...p, [k]: v }))

  function openAdd() { setEditing(null); setForm(empty); setOpen(true) }
  function openEdit(y: AcademicYear) {
    setEditing(y)
    const { id, ...r } = y; void id
    setForm({ ...empty, ...r })
    setOpen(true)
  }
  function save() {
    if (!form.name.trim() || !form.startDate || !form.endDate) { toast.error("Name, start date and end date are required."); return }
    if (form.startDate > form.endDate) { toast.error("Start date must be before end date."); return }
    const dup = academicYears.some((y) => y.name.trim().toLowerCase() === form.name.trim().toLowerCase() && y.id !== editing?.id)
    if (dup) { toast.error("Academic year name must be unique."); return }
    const payload: Omit<AcademicYear, "id"> = {
      ...form,
      name: form.name.trim(),
      isCurrent: !!form.isCurrent || form.status === "Active",
      status: (form.status as AcademicYear["status"]) || "Upcoming",
    }
    if (payload.isCurrent || payload.status === "Active") { payload.isCurrent = true; payload.status = "Active" }

    if (editing) {
      setAcademicYears((prev) => prev.map((y) => {
        if (y.id === editing.id) return { ...editing, ...payload }
        if (payload.isCurrent) return { ...y, isCurrent: false, status: y.status === "Active" ? "Inactive" : y.status }
        return y
      }))
      toast.success("Academic year updated.")
    } else {
      const newY: AcademicYear = { id: uid("ay"), ...payload }
      setAcademicYears((prev) => {
        const base = payload.isCurrent ? prev.map((y) => ({ ...y, isCurrent: false, status: y.status === "Active" ? "Inactive" as const : y.status })) : prev
        return [newY, ...base]
      })
      toast.success("Academic year created.")
    }
    setOpen(false)
  }

  function activate(id: string) {
    setAcademicYears((prev) => prev.map((y) => y.id === id ? { ...y, isCurrent: true, status: "Active" } : { ...y, isCurrent: false, status: y.status === "Active" ? "Inactive" : y.status }))
    toast.success("Academic year set as current.")
  }
  function closeYear(id: string) {
    const y = academicYears.find((x) => x.id === id)
    if (y?.isCurrent) { toast.error("Cannot close the current active academic year. Activate another year first."); return }
    setAcademicYears((prev) => prev.map((x) => x.id === id ? { ...x, status: "Completed", isCurrent: false } : x))
    toast.success("Academic year closed.")
  }

  const dependentCount = (name: string) => students.filter((s) => s.academicYear === name || s.academicYearId === (academicYears.find(a=>a.name===name)?.id)).length

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Academic Years" description="Configure academic years, semester windows, and admission periods." actionLabel="Add Academic Year" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>Academic Year</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead className="hidden lg:table-cell">Admission Period</TableHead>
              <TableHead className="hidden md:table-cell">Students</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {rows.length === 0 ? <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No academic years found.</TableCell></TableRow> : rows.map((y) => {
                const ds = displayStatus(y, today)
                return (
                  <TableRow key={y.id}>
                    <TableCell className="font-medium">{y.name}{y.isCurrent ? <span className="ml-2 text-xs text-muted-foreground">(current)</span> : null}</TableCell>
                    <TableCell>{y.startDate}</TableCell>
                    <TableCell>{y.endDate}</TableCell>
                    <TableCell className="hidden lg:table-cell">{y.admissionPeriodStart && y.admissionPeriodEnd ? `${y.admissionPeriodStart} → ${y.admissionPeriodEnd}` : "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{dependentCount(y.name)}</TableCell>
                    <TableCell><StatusBadge status={ds} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setView(y)}><Eye className="size-4" />View details</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(y)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {!y.isCurrent && <DropdownMenuItem onClick={() => activate(y.id)}><CheckCircle2 className="size-4" />Set as current</DropdownMenuItem>}
                          {!y.isCurrent && ds !== "Completed" && <DropdownMenuItem onClick={() => closeYear(y.id)}><XCircle className="size-4" />Close year</DropdownMenuItem>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">Only one academic year can be current/active at a time. Academic years with dependent students are not deleted.</p>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Academic Year" : "Add Academic Year"}</DialogTitle>
            <DialogDescription>Configure academic year dates and semester/admission windows.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Academic Year Name *</Label><Input value={form.name} onChange={(e)=>set("name", e.target.value)} placeholder="2026-27" /></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v)=>{ if(v) set("status", v as AcademicYear["status"]) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="Active">Active (current)</SelectItem>
                  <SelectItem value="Upcoming">Upcoming</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Start Date *</Label><Input type="date" value={form.startDate} onChange={(e)=>set("startDate", e.target.value)} /></div>
            <div className="space-y-2"><Label>End Date *</Label><Input type="date" value={form.endDate} onChange={(e)=>set("endDate", e.target.value)} /></div>
            <div className="space-y-2"><Label>Odd Semester Start</Label><Input type="date" value={form.semesterStartOdd ?? ""} onChange={(e)=>set("semesterStartOdd", e.target.value)} /></div>
            <div className="space-y-2"><Label>Odd Semester End</Label><Input type="date" value={form.semesterEndOdd ?? ""} onChange={(e)=>set("semesterEndOdd", e.target.value)} /></div>
            <div className="space-y-2"><Label>Even Semester Start</Label><Input type="date" value={form.semesterStartEven ?? ""} onChange={(e)=>set("semesterStartEven", e.target.value)} /></div>
            <div className="space-y-2"><Label>Even Semester End</Label><Input type="date" value={form.semesterEndEven ?? ""} onChange={(e)=>set("semesterEndEven", e.target.value)} /></div>
            <div className="space-y-2"><Label>Admission Period Start</Label><Input type="date" value={form.admissionPeriodStart ?? ""} onChange={(e)=>set("admissionPeriodStart", e.target.value)} /></div>
            <div className="space-y-2"><Label>Admission Period End</Label><Input type="date" value={form.admissionPeriodEnd ?? ""} onChange={(e)=>set("admissionPeriodEnd", e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save changes" : "Add academic year"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!view} onOpenChange={(o)=>{ if(!o) setView(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {view && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>Academic Year {view.name}</SheetTitle>
                <SheetDescription>{displayStatus(view, today)} {view.isCurrent ? "• Current active year" : ""}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-muted-foreground">Start</p><p className="font-medium">{view.startDate}</p></div>
                  <div><p className="text-muted-foreground">End</p><p className="font-medium">{view.endDate}</p></div>
                  <div><p className="text-muted-foreground">Odd Semester</p><p className="font-medium">{view.semesterStartOdd || "—"} → {view.semesterEndOdd || "—"}</p></div>
                  <div><p className="text-muted-foreground">Even Semester</p><p className="font-medium">{view.semesterStartEven || "—"} → {view.semesterEndEven || "—"}</p></div>
                  <div className="col-span-2"><p className="text-muted-foreground">Admission Period</p><p className="font-medium">{view.admissionPeriodStart || "—"} → {view.admissionPeriodEnd || "—"}</p></div>
                  <div><p className="text-muted-foreground">Mapped Students</p><p className="font-medium">{dependentCount(view.name)}</p></div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
