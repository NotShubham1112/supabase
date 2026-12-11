"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Subject } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Pencil, Power, Eye } from "lucide-react"
import { RoleGate } from "@/components/erp/role-gate"

const empty: Omit<Subject,"id"> = { name:"", code:"", course:"", courseId:"", semester:1, credits:3, faculty:"", facultyId:"", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 }

export default function SubjectsPage() {
  return <RoleGate allow={["Principal","Administrator"]}><Inner /></RoleGate>
}
function Inner() {
  const { subjects, setSubjects, courses, faculty, students, timetable, attendance, examinations, uid } = useData()
  const [q, setQ] = React.useState("")
  const [courseFilter, setCourseFilter] = React.useState("all")
  const [semFilter, setSemFilter] = React.useState("all")
  const [typeFilter, setTypeFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Subject | null>(null)
  const [toggleId, setToggleId] = React.useState<string | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState(empty)
  const filtered = subjects.filter((s) => {
    const matchQ = `${s.name} ${s.code} ${s.course} ${s.faculty}`.toLowerCase().includes(q.toLowerCase())
    const matchC = courseFilter === "all" || s.courseId === courseFilter || s.course === courseFilter
    const matchSem = semFilter === "all" || String(s.semester) === semFilter
    const matchType = typeFilter === "all" || s.type === typeFilter
    return matchQ && matchC && matchSem && matchType
  })
  const set = (k: keyof typeof empty, v: string | number) => setForm((p) => ({ ...p, [k]: v }))
  function openAdd(){ setEditing(null); setForm(empty); setOpen(true) }
  function openEdit(s: Subject){ setEditing(s); const {id,...r}=s; void id; setForm({ ...empty, ...r }); setOpen(true) }
  function save(){
    if(!form.name.trim() || !form.code.trim() || (!form.courseId && !form.course)){ toast.error("Name, code, and course are required."); return }
    const code = form.code.trim().toUpperCase()
    const dup = subjects.some((s)=>s.code.toUpperCase()===code && s.id!==editing?.id)
    if(dup){ toast.error("Subject code must be unique."); return }
    const course = courses.find((c)=>c.id===form.courseId) ?? courses.find((c)=>c.name===form.course)
    const fac = faculty.find((f)=>f.id===form.facultyId) ?? faculty.find((f)=>f.name===form.faculty)
    const payload = { ...form, name: form.name.trim(), code, courseId: course?.id ?? form.courseId, course: course?.name ?? form.course, facultyId: fac?.id ?? form.facultyId, faculty: fac?.name ?? form.faculty ?? "", semester: Number(form.semester)||1, credits: Number(form.credits)||0, lectureHoursPerWeek: Number(form.lectureHoursPerWeek)||0, practicalHoursPerWeek: Number(form.practicalHoursPerWeek)||0, status: form.status ?? "Active" }
    if(editing){ setSubjects((p)=>p.map((x)=>x.id===editing.id?{...editing,...payload}:x)); toast.success("Subject updated.") }
    else { setSubjects((p)=>[{id:uid("sub"),...payload},...p]); toast.success("Subject added.") }
    setOpen(false)
  }
  function subjectStudents(s: Subject){ return students.filter((st)=> (s.course && st.course===s.course) && (s.semester ? st.semester===s.semester : true)) }
  function subjectSlots(s: Subject){ return timetable.filter((t)=>t.subject===s.name || (s.course && t.course===s.course && t.subject===s.name)) }
  function subjectAttendance(s: Subject){ return attendance.filter((a)=>a.subject===s.name) }
  function subjectExams(s: Subject){ return examinations.filter((e)=>e.subject===s.name) }
  const viewing = subjects.find((s)=>s.id===viewId) ?? null
  const toggleTarget = subjects.find((s)=>s.id===toggleId) ?? null

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Subjects" description="Manage subjects, credits, and faculty assignments." actionLabel="Add Subject" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
          <SearchInput value={q} onChange={setQ} placeholder="Search subjects..." />
          <Select value={courseFilter} onValueChange={(v)=>{ if(v) setCourseFilter(v) }}>
            <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Course" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Courses</SelectItem>
              {courses.map((c)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectGroup></SelectContent>
          </Select>
          <Select value={semFilter} onValueChange={(v)=>{ if(v) setSemFilter(v) }}>
            <SelectTrigger className="w-full md:w-36"><SelectValue placeholder="Semester" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Semesters</SelectItem>
              {[1,2,3,4,5,6,7,8].map((n)=><SelectItem key={n} value={String(n)}>Sem {n}</SelectItem>)}
            </SelectGroup></SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={(v)=>{ if(v) setTypeFilter(v) }}>
            <SelectTrigger className="w-full md:w-36"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Theory">Theory</SelectItem>
              <SelectItem value="Practical">Practical</SelectItem>
              <SelectItem value="Lab">Lab</SelectItem>
              <SelectItem value="Tutorial">Tutorial</SelectItem>
            </SelectGroup></SelectContent>
          </Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>Code</TableHead><TableHead>Subject</TableHead><TableHead className="hidden md:table-cell">Course</TableHead><TableHead className="hidden md:table-cell">Sem</TableHead><TableHead className="hidden lg:table-cell">Credits</TableHead><TableHead className="hidden lg:table-cell">Faculty</TableHead><TableHead>Type</TableHead><TableHead className="hidden lg:table-cell">Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length===0 ? <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No subjects found.</TableCell></TableRow> : filtered.map((s)=>(
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.code}</TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell className="hidden md:table-cell">{s.course}</TableCell>
                  <TableCell className="hidden md:table-cell">{s.semester}</TableCell>
                  <TableCell className="hidden lg:table-cell">{s.credits}</TableCell>
                  <TableCell className="hidden lg:table-cell">{s.faculty || "—"}</TableCell>
                  <TableCell><StatusBadge status={s.type} /></TableCell>
                  <TableCell className="hidden lg:table-cell"><StatusBadge status={s.status ?? "Active"} /></TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={()=>setViewId(s.id)}><Eye className="size-4" />View details</DropdownMenuItem>
                        <DropdownMenuItem onClick={()=>openEdit(s)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant={(s.status ?? "Active")==="Active" ? "destructive" : undefined} onClick={()=>setToggleId(s.id)}><Power className="size-4" />{(s.status ?? "Active")==="Active"?"Deactivate":"Reactivate"}</DropdownMenuItem>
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
          <DialogHeader><DialogTitle>{editing?"Edit Subject":"Add Subject"}</DialogTitle><DialogDescription>Subject master record linked to course and faculty.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Subject Name *</Label><Input value={form.name} onChange={(e)=>set("name",e.target.value)} /></div>
            <div className="space-y-2"><Label>Code *</Label><Input value={form.code} onChange={(e)=>set("code",e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Course *</Label>
              <Select value={form.courseId || undefined} onValueChange={(v)=>{ if(v){ const c=courses.find((x)=>x.id===v); setForm((p)=>({...p, courseId:v, course:c?.name ?? p.course})) } }}><SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger><SelectContent><SelectGroup>{courses.map((c)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Semester</Label><Input type="number" min={1} max={10} value={form.semester} onChange={(e)=>set("semester",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Credits</Label><Input type="number" min={0} value={form.credits} onChange={(e)=>set("credits",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Assigned Faculty</Label>
              <Select value={form.facultyId || undefined} onValueChange={(v)=>{ if(v){ const f=faculty.find((x)=>x.id===v); setForm((p)=>({...p, facultyId:v, faculty:f?.name ?? p.faculty})) } }}><SelectTrigger className="w-full"><SelectValue placeholder="Select faculty" /></SelectTrigger><SelectContent><SelectGroup>{faculty.map((f)=><SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Type</Label>
              <Select value={form.type} onValueChange={(v)=>{ if(v) set("type",v as Subject["type"])}}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Theory">Theory</SelectItem><SelectItem value="Practical">Practical</SelectItem><SelectItem value="Lab">Lab</SelectItem><SelectItem value="Tutorial">Tutorial</SelectItem></SelectGroup></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Lecture Hours / Week</Label><Input type="number" min={0} value={form.lectureHoursPerWeek ?? 0} onChange={(e)=>set("lectureHoursPerWeek",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Practical Hours / Week</Label><Input type="number" min={0} value={form.practicalHoursPerWeek ?? 0} onChange={(e)=>set("practicalHoursPerWeek",Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status ?? "Active"} onValueChange={(v)=>{ if(v) set("status",v as "Active"|"Inactive")}}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent></Select>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save}>{editing?"Save changes":"Add subject"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewing} onOpenChange={(o)=>{ if(!o) setViewId(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          {viewing && (()=>{ const s=viewing; const ss=subjectStudents(s); const slots=subjectSlots(s); const att=subjectAttendance(s); const exams=subjectExams(s); const present=att.filter((a)=>a.status==="Present"||a.status==="Late").length; const pct=att.length?Math.round((present/att.length)*100):null; return (<>
            <SheetHeader className="border-b">
              <SheetTitle>{s.name}</SheetTitle>
              <SheetDescription>{s.code} • {s.course} • Sem {s.semester}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 p-4 text-sm">
              <section className="space-y-2">
                <h3 className="font-medium">Overview</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div><span className="text-muted-foreground">Type:</span> <StatusBadge status={s.type} /></div>
                  <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={s.status ?? "Active"} /></div>
                  <div><span className="text-muted-foreground">Credits:</span> {s.credits}</div>
                  <div><span className="text-muted-foreground">Faculty:</span> {s.faculty || "—"}</div>
                  <div><span className="text-muted-foreground">Lecture hrs/week:</span> {s.lectureHoursPerWeek ?? 0}</div>
                  <div><span className="text-muted-foreground">Practical hrs/week:</span> {s.practicalHoursPerWeek ?? 0}</div>
                </div>
              </section>
              <section className="grid gap-3 sm:grid-cols-3">
                {[ ["Mapped students", ss.length], ["Timetable slots", slots.length], ["Exam records", exams.length] ].map(([label,val])=> (
                  <div key={String(label)} className="rounded-lg border p-3"><div className="text-muted-foreground">{label}</div><div className="text-xl font-semibold">{val as number}</div></div>
                ))}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Enrolled Students (by course/semester)</h3>
                {ss.length===0 ? <p className="text-muted-foreground">No matching students in current seed.</p> : <p className="text-muted-foreground">{ss.slice(0,8).map((st)=>`${st.firstName} ${st.lastName}`).join(", ")}{ss.length>8?"…":""}</p>}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Timetable Slots</h3>
                {slots.length===0 ? <p className="text-muted-foreground">No timetable slots mapped.</p> : <ul className="list-disc pl-5">{slots.map((t)=><li key={t.id}>{t.day} {t.startTime}-{t.endTime} • {t.room} • {t.faculty}</li>)}</ul>}
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Attendance / Exam Summary</h3>
                <p className="text-muted-foreground">Attendance records: {att.length}{pct!==null?` • Approx. attendance: ${pct}%`:""}. Exams configured: {exams.length}.</p>
              </section>
            </div>
          </>) })()}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!toggleTarget} onOpenChange={(o)=>{if(!o) setToggleId(null)}} title={(toggleTarget?.status ?? "Active")==="Active"?"Deactivate subject?":"Reactivate subject?"} description={(toggleTarget?.status ?? "Active")==="Active"?"This will mark the subject inactive. Linked records remain intact.":"This will mark the subject active."} confirmLabel={(toggleTarget?.status ?? "Active")==="Active"?"Deactivate":"Reactivate"} onConfirm={()=>{ if(toggleTarget){ const next=(toggleTarget.status ?? "Active")==="Active"?"Inactive":"Active"; setSubjects((p)=>p.map((x)=>x.id===toggleTarget.id?{...x,status:next}:x)); toast.success(next==="Active"?"Subject reactivated.":"Subject deactivated."); setToggleId(null)} }} />
    </div>
  )
}
