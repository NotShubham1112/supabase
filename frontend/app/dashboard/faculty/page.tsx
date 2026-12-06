"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Faculty } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MoreHorizontal, Pencil, Eye, UserX, UserCheck } from "lucide-react"

const empty: Omit<Faculty, "id"> = {
  employeeId: "", name: "", email: "", phone: "", department: "", designation: "", qualification: "", experience: 0,
  joiningDate: "", employmentType: "Full-time", status: "Active", subjects: [],
  dob: "", gender: "Male", address: "", photo: "", specialization: "", assignedCourses: [], assignedSemesters: [], assignedDivisions: [],
}

export default function FacultyPage() {
  return <RoleGate allow={["Principal", "Administrator"]}><FacultyInner /></RoleGate>
}

function FacultyInner() {
  const { faculty, setFaculty, departments, courses, subjects, timetable, documents, uid } = useData()
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Faculty | null>(null)
  const [statusId, setStatusId] = React.useState<string | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState(empty)

  const filtered = faculty.filter((f) => {
    const hay = `${f.employeeId} ${f.name} ${f.email} ${f.department} ${f.designation} ${f.phone}`.toLowerCase()
    return (!q || hay.includes(q.toLowerCase())) && (dept === "all" || f.department === dept) && (statusFilter === "all" || f.status === statusFilter)
  })
  const set = (k: keyof Omit<Faculty, "id">, v: unknown) => setForm((p) => ({ ...p, [k]: v }))
  function openAdd() { setEditing(null); setForm({ ...empty, employeeId: `FAC-${String(faculty.length + 1).padStart(3, "0")}` }); setOpen(true) }
  function openEdit(f: Faculty) { setEditing(f); const { id, ...rest } = f; void id; setForm({ ...empty, ...rest, assignedCourses: rest.assignedCourses ?? [], assignedSemesters: rest.assignedSemesters ?? [], assignedDivisions: rest.assignedDivisions ?? [], subjects: rest.subjects ?? [] }); setOpen(true) }
  function save() {
    if (!form.name.trim() || !form.employeeId.trim() || !form.department) { toast.error("Name, employee ID, and department are required."); return }
    if (!form.email.trim()) { toast.error("Email is required."); return }
    const payload = { ...form, name: form.name.trim(), employeeId: form.employeeId.trim(), email: form.email.trim(), phone: form.phone.trim() }
    if (editing) { setFaculty((p) => p.map((x) => x.id === editing.id ? { ...editing, ...payload } : x)); toast.success("Faculty updated.") }
    else { setFaculty((p) => [{ id: uid("fac"), ...payload }, ...p]); toast.success("Faculty member added.") }
    setOpen(false)
  }
  function toggleStatus(f: Faculty) { setStatusId(f.id) }
  const statusTarget = faculty.find((f) => f.id === statusId) ?? null
  const viewing = faculty.find((f) => f.id === viewId) ?? null
  const viewTimetable = viewing ? timetable.filter((t) => t.faculty === viewing.name) : []
  const viewDocs = viewing ? documents.filter((d) => d.owner === viewing.name || d.owner === viewing.employeeId) : []

  function toggleArrayValue(key: "assignedCourses" | "assignedDivisions" | "subjects", value: string) {
    setForm((p) => {
      const arr = (p[key] ?? []) as string[]
      return { ...p, [key]: arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value] }
    })
  }
  function toggleSemester(sem: number) {
    setForm((p) => {
      const arr = p.assignedSemesters ?? []
      return { ...p, assignedSemesters: arr.includes(sem) ? arr.filter((x) => x !== sem) : [...arr, sem].sort((a,b)=>a-b) }
    })
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Faculty & Staff" description="Manage faculty records, assignments, and status." actionLabel="Add Faculty" onAction={openAdd} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search faculty..." />
          <Select value={dept} onValueChange={(v) => { if (v) setDept(v) }}>
            <SelectTrigger className="w-full md:w-[220px]"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All departments</SelectItem>{departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { if (v) setStatusFilter(v) }}>
            <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All statuses</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="On Leave">On Leave</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent>
          </Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>Employee ID</TableHead><TableHead>Faculty Name</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead className="hidden lg:table-cell">Designation</TableHead><TableHead className="hidden xl:table-cell">Email</TableHead><TableHead className="hidden lg:table-cell">Phone</TableHead><TableHead className="hidden md:table-cell">Employment Type</TableHead><TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 ? <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No faculty found.</TableCell></TableRow> : filtered.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.employeeId}</TableCell>
                  <TableCell><div className="font-medium">{f.name}</div><div className="text-xs text-muted-foreground xl:hidden">{f.email}</div></TableCell>
                  <TableCell className="hidden md:table-cell">{f.department}</TableCell>
                  <TableCell className="hidden lg:table-cell">{f.designation}</TableCell>
                  <TableCell className="hidden xl:table-cell">{f.email}</TableCell>
                  <TableCell className="hidden lg:table-cell">{f.phone || "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">{f.employmentType}</TableCell>
                  <TableCell><StatusBadge status={f.status} /></TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewId(f.id)}><Eye className="size-4" />View profile</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(f)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant={f.status === "Active" ? "destructive" : undefined} onClick={() => toggleStatus(f)}>
                          {f.status === "Active" ? <><UserX className="size-4" />Mark inactive</> : <><UserCheck className="size-4" />Reactivate</>}
                        </DropdownMenuItem>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{editing ? "Edit Faculty" : "Faculty Registration"}</DialogTitle><DialogDescription>Faculty record (frontend demo, local state).</DialogDescription></DialogHeader>
          <div className="grid gap-5 py-2">
            <section className="space-y-3">
              <p className="text-sm font-medium">Personal</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2"><Label>Full Name *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
                <div className="space-y-2"><Label>Date of Birth</Label><Input type="date" value={form.dob ?? ""} onChange={(e) => set("dob", e.target.value)} /></div>
                <div className="space-y-2"><Label>Gender</Label>
                  <Select value={form.gender ?? "Male"} onValueChange={(v) => { if (v) set("gender", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectGroup></SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
                <div className="space-y-2"><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
                <div className="space-y-2 sm:col-span-2"><Label>Address</Label><Textarea value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} /></div>
                <div className="space-y-2 sm:col-span-2"><Label>Photo</Label><Input placeholder="Photo upload placeholder (frontend-only demo)" value={form.photo ?? ""} onChange={(e) => set("photo", e.target.value)} /><p className="text-xs text-muted-foreground">Photo upload is a placeholder in this frontend-only stage.</p></div>
              </div>
            </section>

            <section className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Employment</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Employee ID *</Label><Input value={form.employeeId} onChange={(e) => set("employeeId", e.target.value)} /></div>
                <div className="space-y-2"><Label>Department *</Label>
                  <Select value={form.department || undefined} onValueChange={(v) => { if (v) set("department", v) }}><SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger><SelectContent><SelectGroup>{departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectGroup></SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Designation</Label><Input value={form.designation} onChange={(e) => set("designation", e.target.value)} /></div>
                <div className="space-y-2"><Label>Qualification</Label><Input value={form.qualification} onChange={(e) => set("qualification", e.target.value)} /></div>
                <div className="space-y-2"><Label>Specialization</Label><Input value={form.specialization ?? ""} onChange={(e) => set("specialization", e.target.value)} /></div>
                <div className="space-y-2"><Label>Joining Date</Label><Input type="date" value={form.joiningDate} onChange={(e) => set("joiningDate", e.target.value)} /></div>
                <div className="space-y-2"><Label>Employment Type</Label>
                  <Select value={form.employmentType} onValueChange={(v) => { if (v) set("employmentType", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Full-time">Full-time</SelectItem><SelectItem value="Part-time">Part-time</SelectItem><SelectItem value="Contract">Contract</SelectItem></SelectGroup></SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Employment Status</Label>
                  <Select value={form.status} onValueChange={(v) => { if (v) set("status", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="On Leave">On Leave</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectGroup></SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Experience (years)</Label><Input type="number" min={0} value={form.experience} onChange={(e) => set("experience", Number(e.target.value))} /></div>
              </div>
            </section>

            <section className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Academic Responsibilities</p>
              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label>Assigned Subjects</Label>
                  <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
                    {subjects.map((s) => (
                      <label key={s.id} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={(form.subjects ?? []).includes(s.name)} onCheckedChange={() => toggleArrayValue("subjects", s.name)} />
                        <span>{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Assigned Courses</Label>
                  <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
                    {courses.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={(form.assignedCourses ?? []).includes(c.name)} onCheckedChange={() => toggleArrayValue("assignedCourses", c.name)} />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Assigned Semesters</Label>
                  <div className="flex flex-wrap gap-3 rounded-md border p-3">
                    {[1,2,3,4,5,6,7,8].map((sem) => (
                      <label key={sem} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={(form.assignedSemesters ?? []).includes(sem)} onCheckedChange={() => toggleSemester(sem)} />
                        <span>Sem {sem}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Assigned Divisions</Label>
                  <div className="flex flex-wrap gap-3 rounded-md border p-3">
                    {["A","B","C","D"].map((div) => (
                      <label key={div} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={(form.assignedDivisions ?? []).includes(div)} onCheckedChange={() => toggleArrayValue("assignedDivisions", div)} />
                        <span>Division {div}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>{editing ? "Save changes" : "Add faculty"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewing} onOpenChange={(o) => { if (!o) setViewId(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
          {viewing && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{viewing.name}</SheetTitle>
                <SheetDescription>{viewing.employeeId} • {viewing.department}</SheetDescription>
              </SheetHeader>
              <div className="p-4">
                <Tabs defaultValue="overview">
                  <TabsList className="flex w-full flex-wrap justify-start">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="employment">Employment</TabsTrigger>
                    <TabsTrigger value="assignments">Subject Assignments</TabsTrigger>
                    <TabsTrigger value="timetable">Timetable</TabsTrigger>
                    <TabsTrigger value="workload">Workload</TabsTrigger>
                    <TabsTrigger value="documents">Documents</TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview" className="space-y-3 pt-4 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><span className="text-muted-foreground">Name:</span> {viewing.name}</div>
                      <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={viewing.status} /></div>
                      <div><span className="text-muted-foreground">Email:</span> {viewing.email}</div>
                      <div><span className="text-muted-foreground">Phone:</span> {viewing.phone || "—"}</div>
                      <div><span className="text-muted-foreground">DOB:</span> {viewing.dob || "—"}</div>
                      <div><span className="text-muted-foreground">Gender:</span> {viewing.gender || "—"}</div>
                      <div className="sm:col-span-2"><span className="text-muted-foreground">Address:</span> {viewing.address || "—"}</div>
                      <div className="sm:col-span-2"><span className="text-muted-foreground">Photo:</span> {viewing.photo || "Placeholder / not uploaded"}</div>
                    </div>
                  </TabsContent>
                  <TabsContent value="employment" className="space-y-3 pt-4 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><span className="text-muted-foreground">Employee ID:</span> {viewing.employeeId}</div>
                      <div><span className="text-muted-foreground">Department:</span> {viewing.department}</div>
                      <div><span className="text-muted-foreground">Designation:</span> {viewing.designation || "—"}</div>
                      <div><span className="text-muted-foreground">Qualification:</span> {viewing.qualification || "—"}</div>
                      <div><span className="text-muted-foreground">Specialization:</span> {viewing.specialization || "—"}</div>
                      <div><span className="text-muted-foreground">Joining Date:</span> {viewing.joiningDate || "—"}</div>
                      <div><span className="text-muted-foreground">Employment Type:</span> {viewing.employmentType}</div>
                      <div><span className="text-muted-foreground">Experience:</span> {viewing.experience} years</div>
                    </div>
                  </TabsContent>
                  <TabsContent value="assignments" className="space-y-3 pt-4 text-sm">
                    <div><p className="text-muted-foreground">Subjects</p><p className="font-medium">{(viewing.subjects ?? []).join(", ") || "—"}</p></div>
                    <div><p className="text-muted-foreground">Courses</p><p className="font-medium">{(viewing.assignedCourses ?? []).join(", ") || "—"}</p></div>
                    <div><p className="text-muted-foreground">Semesters</p><p className="font-medium">{(viewing.assignedSemesters ?? []).map((s) => `Sem ${s}`).join(", ") || "—"}</p></div>
                    <div><p className="text-muted-foreground">Divisions</p><p className="font-medium">{(viewing.assignedDivisions ?? []).join(", ") || "—"}</p></div>
                  </TabsContent>
                  <TabsContent value="timetable" className="pt-4">
                    <div className="overflow-hidden rounded-lg border">
                      <Table>
                        <TableHeader className="bg-muted"><TableRow><TableHead>Day</TableHead><TableHead>Time</TableHead><TableHead>Subject</TableHead><TableHead>Course</TableHead><TableHead>Room</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewTimetable.length === 0 ? <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">No timetable entries.</TableCell></TableRow> : viewTimetable.map((t) => (
                            <TableRow key={t.id}><TableCell>{t.day}</TableCell><TableCell>{t.startTime}-{t.endTime}</TableCell><TableCell>{t.subject}</TableCell><TableCell>{t.course}</TableCell><TableCell>{t.room}</TableCell></TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                  <TabsContent value="workload" className="pt-4">
                    <div className="grid gap-3 sm:grid-cols-3 text-sm">
                      <div className="rounded-lg border p-3"><div className="text-muted-foreground">Subjects</div><div className="text-xl font-semibold">{(viewing.subjects ?? []).length}</div></div>
                      <div className="rounded-lg border p-3"><div className="text-muted-foreground">Courses</div><div className="text-xl font-semibold">{(viewing.assignedCourses ?? []).length}</div></div>
                      <div className="rounded-lg border p-3"><div className="text-muted-foreground">Timetable slots</div><div className="text-xl font-semibold">{viewTimetable.length}</div></div>
                    </div>
                  </TabsContent>
                  <TabsContent value="documents" className="pt-4">
                    <div className="overflow-hidden rounded-lg border">
                      <Table>
                        <TableHeader className="bg-muted"><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Uploaded</TableHead><TableHead>Size</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewDocs.length === 0 ? <TableRow><TableCell colSpan={4} className="h-20 text-center text-muted-foreground">No documents found for this faculty member.</TableCell></TableRow> : viewDocs.map((d) => (
                            <TableRow key={d.id}><TableCell className="font-medium">{d.name}</TableCell><TableCell>{d.category}</TableCell><TableCell>{d.uploadedOn}</TableCell><TableCell>{d.size}</TableCell></TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!statusTarget} onOpenChange={(o) => { if (!o) setStatusId(null) }} title={statusTarget?.status === "Active" ? "Mark faculty inactive?" : "Reactivate faculty?"} description={statusTarget?.status === "Active" ? "This will mark the faculty member as inactive. No record is deleted." : "This will mark the faculty member as active."} confirmLabel={statusTarget?.status === "Active" ? "Mark inactive" : "Reactivate"} onConfirm={() => { if (statusTarget) { const next = statusTarget.status === "Active" ? "Inactive" : "Active"; setFaculty((p) => p.map((x) => x.id === statusTarget.id ? { ...x, status: next } : x)); toast.success(next === "Active" ? "Faculty reactivated." : "Faculty marked inactive."); setStatusId(null) } }} />
    </div>
  )
}
