"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Course } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Power, Eye } from "lucide-react"
import { RoleGate } from "@/components/erp/role-gate"

const empty: Omit<Course,"id"> = { name:"", code:"", department:"", departmentId:"", degreeType:"B.Tech", duration:4, totalSemesters:8, status:"Active", intake:60, description:"" }

export default function CoursesPage() {
  return <RoleGate allow={["Principal","Administrator"]}><CoursesInner /></RoleGate>
}
function CoursesInner() {
  const { courses, setCourses, departments, subjects, students, faculty, uid } = useData()
  const [q, setQ] = React.useState("")
  const [deptFilter, setDeptFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Course | null>(null)
  const [toggleId, setToggleId] = React.useState<string | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState(empty)
  const filtered = courses.filter((c) => {
    const matchQ = `${c.name} ${c.code} ${c.department} ${c.degreeType}`.toLowerCase().includes(q.toLowerCase())
    const matchD = deptFilter === "all" || c.departmentId === deptFilter || c.department === deptFilter
    const matchS = statusFilter === "all" || c.status === statusFilter
    return matchQ && matchD && matchS
  })
  const set = (k: keyof typeof empty, v: string | number) => setForm((p) => ({ ...p, [k]: v }))
  function openAdd(){ setEditing(null); setForm(empty); setOpen(true) }
  function openEdit(c: Course){ setEditing(c); const {id,...r}=c; void id; setForm({ ...empty, ...r }); setOpen(true) }
  function save(){
    if(!form.name.trim() || !form.code.trim() || (!form.departmentId && !form.department)){ toast.error("Name, code, and department are required."); return }
    const code = form.code.trim().toUpperCase()
    const dup = courses.some((c)=>c.code.toUpperCase()===code && c.id!==editing?.id)
    if(dup){ toast.error("Course code must be unique."); return }
    const dept = departments.find((d)=>d.id===form.departmentId) ?? departments.find((d)=>d.name===form.department)
    const payload = { ...form, name: form.name.trim(), code, departmentId: dept?.id ?? form.departmentId, department: dept?.name ?? form.department, degreeType: form.degreeType.trim(), description: form.description?.trim() ?? "", duration: Number(form.duration)||0, totalSemesters: Number(form.totalSemesters)||0, intake: Number(form.intake)||0 }
    if(editing){ setCourses((p)=>p.map((x)=>x.id===editing.id?{...editing,...payload}:x)); toast.success("Course updated.") }
    else { setCourses((p)=>[{id:uid("course"),...payload},...p]); toast.success("Course added.") }
    setOpen(false)
  }
  function courseSubjects(c: Course){ return subjects.filter((s)=> (s.courseId && s.courseId===c.id) || s.course===c.name) }
  function courseStudents(c: Course){ return students.filter((s)=>s.course===c.name) }
  function courseFaculty(c: Course){ const names = new Set(courseSubjects(c).map((s)=>s.faculty).filter(Boolean)); return faculty.filter((f)=>names.has(f.name) || f.department===c.department) }
  const viewing = courses.find((c)=>c.id===viewId) ?? null
  const toggleTarget = courses.find((c)=>c.id===toggleId) ?? null

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Courses" description="Manage degree programs and course structures." actionLabel="Add Course" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search courses..." />
          <Select value={deptFilter} onValueChange={(v)=>{ if(v) setDeptFilter(v) }}>
            <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((d)=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectGroup></SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v)=>{ if(v) setStatusFilter(v) }}>
            <SelectTrigger className="w-full md:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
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
              <TableHead>Course</TableHead><TableHead>Code</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead className="hidden md:table-cell">Duration</TableHead><TableHead className="hidden lg:table-cell">Intake</TableHead><TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length===0 ? <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No courses found.</TableCell></TableRow> : filtered.map((c)=>(
                <TableRow key={c.id}>
                  <TableCell><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.degreeType}</div></TableCell>
                  <TableCell className="font-medium">{c.code}</TableCell>
                  <TableCell className="hidden md:table-cell">{c.department}</TableCell>
                  <TableCell className="hidden md:table-cell">{c.duration} yrs / {c.totalSemesters} sem</TableCell>
                  <TableCell className="hidden lg:table-cell">{c.intake ?? "—"}</TableCell>
                  <TableCell><StatusBadge status={c.status} /></TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={()=>setViewId(c.id)}><Eye className="size-4" />View details</DropdownMenuItem>
                        <DropdownMenuItem onClick={()=>openEdit(c)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant={c.status==="Active" ? "destructive" : undefined} onClick={()=>setToggleId(c.id)}><Power className="size-4" />{c.status==="Active"?"Deactivate":"Reactivate"}</DropdownMenuItem>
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
          <DialogHeader><DialogTitle>{editing?"Edit Course":"Add Course"}</DialogTitle><DialogDescription>Course master record. Department relation is stored for consistent reporting.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Course Name *</Label><Input value={form.name} onChange={(e)=>set("name",e.target.value)} /></div>
            <div className="space-y-2"><Label>Code *</Label><Input value={form.code} onChange={(e)=>set("code",e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Department *</Label>
              <Select value={form.departmentId || undefined} onValueChange={(v)=>{ if(v){ const d = departments.find((x)=>x.id===v); setForm((p)=>({...p, departmentId:v, department:d?.name ?? p.department})) } }}><SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger><SelectContent><SelectGroup>{departments.map((d)=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Degree Type</Label><Input value={form.degreeType} onChange={(e)=>set("degreeType",e.target.value)} placeholder="B.Tech / B.E. / M.Tech" /></div>
            <div className="space-y-2"><Label>Approved Intake</Label><Input type="number" min={0} value={form.intake ?? 0} onChange={(e)=>set("intake",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Duration (years)</Label><Input type="number" min={1} value={form.duration} onChange={(e)=>set("duration",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Total Semesters</Label><Input type="number" min={1} value={form.totalSemesters} onChange={(e)=>set("totalSemesters",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v)=>{ if(v) set("status",v as Course["status"])}}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2 sm:col-span-2"><Label>Description</Label><Textarea value={form.description ?? ""} onChange={(e)=>set("description",e.target.value)} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save}>{editing?"Save changes":"Add course"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewing} onOpenChange={(o)=>{ if(!o) setViewId(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          {viewing && (()=>{ const c = viewing; const cs = courseSubjects(c); const cst = courseStudents(c); const cf = courseFaculty(c); return (<>
            <SheetHeader className="border-b">
              <SheetTitle>{c.name}</SheetTitle>
              <SheetDescription>{c.code} • {c.department}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 p-4 text-sm">
              <section className="space-y-2">
                <h3 className="font-medium">Overview</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div><span className="text-muted-foreground">Degree:</span> {c.degreeType}</div>
                  <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={c.status} /></div>
                  <div><span className="text-muted-foreground">Duration:</span> {c.duration} years ({c.totalSemesters} semesters)</div>
                  <div><span className="text-muted-foreground">Intake:</span> {c.intake ?? "—"}</div>
                  <div className="sm:col-span-2"><span className="text-muted-foreground">Description:</span> {c.description || "—"}</div>
                </div>
              </section>
              <section className="grid gap-3 sm:grid-cols-3">
                {[ ["Subjects", cs.length], ["Students", cst.length], ["Faculty (mapped)", cf.length] ].map(([label,val])=> (
                  <div key={String(label)} className="rounded-lg border p-3"><div className="text-muted-foreground">{label}</div><div className="text-xl font-semibold">{val as number}</div></div>
                ))}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Assigned Subjects</h3>
                {cs.length===0 ? <p className="text-muted-foreground">No subjects mapped.</p> : <ul className="list-disc pl-5">{cs.map((s)=><li key={s.id}>Sem {s.semester}: {s.name} <span className="text-muted-foreground">({s.code})</span></li>)}</ul>}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Enrolled Students</h3>
                {cst.length===0 ? <p className="text-muted-foreground">No students mapped.</p> : <p className="text-muted-foreground">{cst.length} enrolled. Recent: {cst.slice(0,6).map((s)=>`${s.firstName} ${s.lastName}`).join(", ")}{cst.length>6?"…":""}</p>}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Assigned Faculty</h3>
                {cf.length===0 ? <p className="text-muted-foreground">No faculty mapped.</p> : <ul className="list-disc pl-5">{cf.slice(0,10).map((f)=><li key={f.id}>{f.name} <span className="text-muted-foreground">({f.department})</span></li>)}</ul>}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Semester Structure</h3>
                <p className="text-muted-foreground">Total semesters: {c.totalSemesters}. Subjects mapped per semester: {Array.from({length: c.totalSemesters}, (_,i)=>i+1).map((sem)=>`S${sem}:${cs.filter((s)=>s.semester===sem).length}`).join(" · ") || "—"}</p>
              </section>
            </div>
          </>) })()}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!toggleTarget} onOpenChange={(o)=>{if(!o) setToggleId(null)}} title={toggleTarget?.status==="Active"?"Deactivate course?":"Reactivate course?"} description={toggleTarget?.status==="Active"?"This will mark the course as inactive. Linked records remain intact.":"This will mark the course as active."} confirmLabel={toggleTarget?.status==="Active"?"Deactivate":"Reactivate"} onConfirm={()=>{ if(toggleTarget){ const next = toggleTarget.status==="Active"?"Inactive":"Active"; setCourses((p)=>p.map((x)=>x.id===toggleTarget.id?{...x,status:next}:x)); toast.success(next==="Active"?"Course reactivated.":"Course deactivated."); setToggleId(null)} }} />
    </div>
  )
}
