"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Department } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Power, Eye } from "lucide-react"
import { RoleGate } from "@/components/erp/role-gate"

const empty: Omit<Department,"id"> = { name:"", code:"", hod:"", description:"", status:"Active", email:"", phone:"", officeLocation:"" }

export default function DepartmentsPage() {
  return <RoleGate allow={["Principal","Administrator"]}><DepartmentsInner /></RoleGate>
}

function DepartmentsInner() {
  const { departments, setDepartments, students, faculty, courses, subjects, uid } = useData()
  const [q, setQ] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Department | null>(null)
  const [toggleId, setToggleId] = React.useState<string | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState(empty)
  const filtered = departments.filter((d) => {
    const matchQ = `${d.name} ${d.code} ${d.hod} ${d.email ?? ""}`.toLowerCase().includes(q.toLowerCase())
    const matchS = statusFilter === "all" || d.status === statusFilter
    return matchQ && matchS
  })
  const set = (k: keyof typeof empty, v: string) => setForm((p) => ({ ...p, [k]: v }))
  function openAdd(){ setEditing(null); setForm(empty); setOpen(true) }
  function openEdit(d: Department){ setEditing(d); const {id,...r}=d; void id; setForm({ ...empty, ...r }); setOpen(true) }
  function save(){
    if(!form.name.trim() || !form.code.trim()){ toast.error("Department name and code are required."); return }
    const code = form.code.trim().toUpperCase()
    const dup = departments.some((d) => d.code.toUpperCase() === code && d.id !== editing?.id)
    if(dup){ toast.error("Department code must be unique."); return }
    const payload = { ...form, name: form.name.trim(), code, hod: form.hod.trim(), description: form.description.trim(), email: form.email?.trim(), phone: form.phone?.trim(), officeLocation: form.officeLocation?.trim() }
    if(editing){ setDepartments((p)=>p.map((x)=>x.id===editing.id?{...editing,...payload}:x)); toast.success("Department updated.") }
    else { setDepartments((p)=>[{id:uid("dept"),...payload}, ...p]); toast.success("Department added.") }
    setOpen(false)
  }
  function deptCourses(d: Department){ return courses.filter((c)=>c.departmentId===d.id || c.department===d.name) }
  function deptFaculty(d: Department){ return faculty.filter((f)=>f.department===d.name) }
  function deptStudents(d: Department){ return students.filter((s)=>s.department===d.name) }
  function deptSubjects(d: Department){ const names = new Set(deptCourses(d).map((c)=>c.name)); const ids = new Set(deptCourses(d).map((c)=>c.id)); return subjects.filter((s)=> (s.courseId && ids.has(s.courseId)) || names.has(s.course)) }
  const viewing = departments.find((d)=>d.id===viewId) ?? null
  const toggleTarget = departments.find((d)=>d.id===toggleId) ?? null

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Departments" description="Manage academic departments and heads of department." actionLabel="Add Department" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search departments..." />
          <Select value={statusFilter} onValueChange={(v)=>{ if(v) setStatusFilter(v) }}>
            <SelectTrigger className="w-full md:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectGroup></SelectContent>
          </Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>Code</TableHead><TableHead>Department</TableHead><TableHead className="hidden md:table-cell">HOD</TableHead><TableHead className="hidden lg:table-cell">Programs</TableHead><TableHead className="hidden lg:table-cell">Faculty</TableHead><TableHead className="hidden lg:table-cell">Students</TableHead><TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length===0 ? <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No departments found.</TableCell></TableRow> : filtered.map((d)=>(
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.code}</TableCell>
                  <TableCell><div className="font-medium">{d.name}</div><div className="line-clamp-1 text-xs text-muted-foreground">{d.description || d.officeLocation || "—"}</div></TableCell>
                  <TableCell className="hidden md:table-cell">{d.hod || "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell">{deptCourses(d).length}</TableCell>
                  <TableCell className="hidden lg:table-cell">{deptFaculty(d).length}</TableCell>
                  <TableCell className="hidden lg:table-cell">{deptStudents(d).length}</TableCell>
                  <TableCell><StatusBadge status={d.status} /></TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={()=>setViewId(d.id)}><Eye className="size-4" />View details</DropdownMenuItem>
                        <DropdownMenuItem onClick={()=>openEdit(d)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant={d.status==="Active" ? "destructive" : undefined} onClick={()=>setToggleId(d.id)}><Power className="size-4" />{d.status==="Active"?"Deactivate":"Reactivate"}</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing?"Edit Department":"Add Department"}</DialogTitle><DialogDescription>Master department record. Changes apply to local demo state.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Department Name *</Label><Input value={form.name} onChange={(e)=>set("name",e.target.value)} /></div>
            <div className="space-y-2"><Label>Code *</Label><Input value={form.code} onChange={(e)=>set("code",e.target.value)} /></div>
            <div className="space-y-2"><Label>Head of Department</Label><Input value={form.hod} onChange={(e)=>set("hod",e.target.value)} /></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v)=>{ if(v) set("status",v as Department["status"]) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Contact Email</Label><Input type="email" value={form.email ?? ""} onChange={(e)=>set("email",e.target.value)} /></div>
            <div className="space-y-2"><Label>Contact Phone</Label><Input value={form.phone ?? ""} onChange={(e)=>set("phone",e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Office Location</Label><Input value={form.officeLocation ?? ""} onChange={(e)=>set("officeLocation",e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={(e)=>set("description",e.target.value)} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save}>{editing?"Save changes":"Add department"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewing} onOpenChange={(o)=>{ if(!o) setViewId(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          {viewing && (()=>{
            const d = viewing; const dc = deptCourses(d); const df = deptFaculty(d); const ds = deptStudents(d); const dsub = deptSubjects(d)
            return (<>
              <SheetHeader className="border-b">
                <SheetTitle>{d.name}</SheetTitle>
                <SheetDescription>{d.code} • {d.hod || "No HOD assigned"}</SheetDescription>
              </SheetHeader>
              <div className="space-y-6 p-4 text-sm">
                <section className="space-y-2">
                  <h3 className="font-medium">Overview</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={d.status} /></div>
                    <div><span className="text-muted-foreground">Email:</span> {d.email || "—"}</div>
                    <div><span className="text-muted-foreground">Phone:</span> {d.phone || "—"}</div>
                    <div><span className="text-muted-foreground">Office:</span> {d.officeLocation || "—"}</div>
                    <div className="sm:col-span-2"><span className="text-muted-foreground">Description:</span> {d.description || "—"}</div>
                  </div>
                </section>
                <section className="grid gap-3 sm:grid-cols-4">
                  {[ ["Programs", dc.length], ["Faculty", df.length], ["Students", ds.length], ["Subjects", dsub.length] ].map(([label,val])=> (
                    <div key={String(label)} className="rounded-lg border p-3"><div className="text-muted-foreground">{label}</div><div className="text-xl font-semibold">{val as number}</div></div>
                  ))}
                </section>
                <section className="space-y-2">
                  <h3 className="font-medium">Courses / Programs</h3>
                  {dc.length===0 ? <p className="text-muted-foreground">No courses mapped.</p> : <ul className="list-disc pl-5">{dc.map((c)=><li key={c.id}>{c.name} <span className="text-muted-foreground">({c.code})</span></li>)}</ul>}
                </section>
                <section className="space-y-2">
                  <h3 className="font-medium">Faculty</h3>
                  {df.length===0 ? <p className="text-muted-foreground">No faculty mapped.</p> : <ul className="list-disc pl-5">{df.map((f)=><li key={f.id}>{f.name} <span className="text-muted-foreground">({f.designation})</span></li>)}</ul>}
                </section>
                <section className="space-y-2">
                  <h3 className="font-medium">Students</h3>
                  {ds.length===0 ? <p className="text-muted-foreground">No students mapped.</p> : <p className="text-muted-foreground">{ds.length} student(s) enrolled. Recent: {ds.slice(0,5).map((s)=>`${s.firstName} ${s.lastName}`).join(", ")}{ds.length>5?"…":""}</p>}
                </section>
                <section className="space-y-2">
                  <h3 className="font-medium">Subjects</h3>
                  {dsub.length===0 ? <p className="text-muted-foreground">No subjects mapped.</p> : <ul className="list-disc pl-5">{dsub.map((s)=><li key={s.id}>{s.name} <span className="text-muted-foreground">({s.code} • Sem {s.semester})</span></li>)}</ul>}
                </section>
                <section className="space-y-2">
                  <h3 className="font-medium">Reports / Summary</h3>
                  <p className="text-muted-foreground">Active courses: {dc.filter((c)=>c.status==="Active").length}. Active faculty: {df.filter((f)=>f.status==="Active").length}. Active students: {ds.filter((s)=>s.status==="Active").length}.</p>
                </section>
              </div>
            </>)
          })()}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!toggleTarget} onOpenChange={(o)=>{if(!o) setToggleId(null)}} title={toggleTarget?.status==="Active"?"Deactivate department?":"Reactivate department?"} description={toggleTarget?.status==="Active"?"This will mark the department as inactive. Linked records remain intact.":"This will mark the department as active."} confirmLabel={toggleTarget?.status==="Active"?"Deactivate":"Reactivate"} onConfirm={()=>{ if(toggleTarget){ const next = toggleTarget.status==="Active"?"Inactive":"Active"; setDepartments((p)=>p.map((x)=>x.id===toggleTarget.id?{...x,status:next}:x)); toast.success(next==="Active"?"Department reactivated.":"Department deactivated."); setToggleId(null)} }} />
    </div>
  )
}
