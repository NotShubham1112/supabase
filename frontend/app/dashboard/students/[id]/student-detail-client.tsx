"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Student, StudentEnrollment } from "@/lib/mock-data"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Pencil, ArrowUpRight, Shuffle, ArrowRightLeft, GraduationCap, Ban } from "lucide-react"

export default function StudentDetailClient({ id }: { id: string }) {
  return <StudentDetailInner id={id} />
}

function StudentDetailInner({ id }: { id: string }) {
  const { students, setStudents, departments, courses, academicYears, studentEnrollments, setStudentEnrollments, attendance, results, payments, documents, uid } = useData()
  const student = students.find((s) => s.id === id)

  const [editOpen, setEditOpen] = React.useState(false)
  const [withdrawOpen, setWithdrawOpen] = React.useState(false)
  const [form, setForm] = React.useState<Student | null>(null)

  const enrollments = studentEnrollments.filter((e) => e.studentId === student?.id).sort((a,b)=> `${b.academicYear}-${b.semester}`.localeCompare(`${a.academicYear}-${a.semester}`))
  const attendanceRows = attendance.filter((a) => a.studentId === student?.studentId || a.studentName === `${student?.firstName} ${student?.lastName}`)
  const resultRows = results.filter((r) => r.studentId === student?.studentId || r.studentName === `${student?.firstName} ${student?.lastName}`)
  const paymentRows = payments.filter((p) => p.studentId === student?.studentId || p.studentName === `${student?.firstName} ${student?.lastName}`)
  const docRows = documents.filter((d) => d.owner === `${student?.firstName} ${student?.lastName}` || d.owner === student?.studentId)

  function upsertEnrollment(s: Student, status: StudentEnrollment["status"]) {
    setStudentEnrollments((prev) => {
      const idx = prev.findIndex((e) => e.studentId === s.id && e.academicYear === s.academicYear && e.semester === s.semester && e.course === s.course)
      const rec: StudentEnrollment = { id: idx >= 0 ? prev[idx].id : uid("en"), studentId: s.id, academicYearId: s.academicYearId || academicYears.find(a=>a.name===s.academicYear)?.id || "", academicYear: s.academicYear, courseId: s.courseId, course: s.course, semester: s.semester, division: s.division, rollNumber: s.rollNumber, status }
      if (idx >= 0) { const copy = [...prev]; copy[idx] = { ...copy[idx], ...rec }; return copy }
      return [rec, ...prev]
    })
  }
  function mutate(mut: (s: Student) => Student, status: StudentEnrollment["status"], msg: string) {
    if (!student) return
    const next = mut(student)
    setStudents((prev) => prev.map((s) => s.id === student.id ? next : s))
    upsertEnrollment(next, status)
    toast.success(msg)
  }

  function openEdit() { if (student) { setForm({ ...student }); setEditOpen(true) } }
  function saveEdit() {
    if (!form) return
    if (!form.firstName || !form.lastName || !form.studentId || !form.department || !form.course) { toast.error("Fill required fields."); return }
    const dep = departments.find((d) => d.id === form.departmentId) || departments.find((d) => d.name === form.department)
    const course = courses.find((c) => c.id === form.courseId) || courses.find((c) => c.name === form.course)
    const ay = academicYears.find((a) => a.id === form.academicYearId) || academicYears.find((a) => a.name === form.academicYear)
    const next: Student = { ...form, departmentId: dep?.id ?? form.departmentId, department: dep?.name ?? form.department, courseId: course?.id ?? form.courseId, course: course?.name ?? form.course, academicYearId: ay?.id ?? form.academicYearId, academicYear: ay?.name ?? form.academicYear }
    setStudents((prev) => prev.map((s) => s.id === next.id ? next : s))
    upsertEnrollment(next, next.status === "Withdrawn" ? "Withdrawn" : next.status === "Graduated" ? "Completed" : "Enrolled")
    setEditOpen(false)
    toast.success("Student updated.")
  }

  function promote() { if (student) mutate((s) => ({ ...s, semester: Math.min(12, s.semester + 1), status: "Active" }), "Promoted", "Promoted to next semester.") }
  function changeDivision() {
    if (!student) return
    const d = window.prompt("Enter new division:", student.division || "A")
    if (!d) return
    mutate((s) => ({ ...s, division: d.trim().toUpperCase() }), "Enrolled", "Division updated.")
  }
  function transferCourse() {
    if (!student) return
    const name = window.prompt(`Enter target course name exactly:\n${courses.map(c=>c.name).join(", ")}`, student.course)
    if (!name) return
    const course = courses.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())
    if (!course) { toast.error("Course not found."); return }
    const dep = departments.find((d) => d.id === course.departmentId) || departments.find((d)=>d.name===course.department)
    mutate((s) => ({ ...s, courseId: course.id, course: course.name, departmentId: dep?.id ?? s.departmentId, department: dep?.name ?? course.department }), "Enrolled", "Course transfer recorded.")
  }
  function markGraduated() { mutate((s) => ({ ...s, status: "Graduated" }), "Completed", "Student marked as graduated.") }
  function doWithdraw() { mutate((s) => ({ ...s, status: "Withdrawn" }), "Withdrawn", "Student withdrawn."); setWithdrawOpen(false) }

  if (!student) {
    return (
      <div className="space-y-4">
        <Button variant="outline" render={<Link href="/dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button>
        <Card><CardContent className="py-10 text-center text-muted-foreground">Student not found.</CardContent></Card>
      </div>
    )
  }

  const set = (k: keyof Student, v: string | number) => setForm((p) => p ? ({ ...p, [k]: v }) : p)

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit" render={<Link href="/dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{student.firstName} {student.lastName}</h2>
            <p className="text-sm text-muted-foreground">{student.studentId}{student.prn ? ` • PRN ${student.prn}` : ""} • {student.course}</p>
          </div>
          <div className="flex flex-wrap gap-2"><StatusBadge status={student.status} /><span className="text-sm text-muted-foreground">Sem {student.semester} • Div {student.division || "—"}</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openEdit}><Pencil className="size-4" />Edit</Button>
          <Button variant="outline" onClick={promote}><ArrowUpRight className="size-4" />Promote</Button>
          <Button variant="outline" onClick={changeDivision}><Shuffle className="size-4" />Division</Button>
          <Button variant="outline" onClick={transferCourse}><ArrowRightLeft className="size-4" />Transfer</Button>
          <Button variant="outline" onClick={markGraduated}><GraduationCap className="size-4" />Graduate</Button>
          <Button variant="destructive" onClick={() => setWithdrawOpen(true)}><Ban className="size-4" />Withdraw</Button>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="personal">Personal Information</TabsTrigger>
          <TabsTrigger value="academic">Academic Records</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="results">Examinations & Results</TabsTrigger>
          <TabsTrigger value="fees">Fee Ledger</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="pt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base">Student Summary</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{student.studentId}</p></div>
              <div><p className="text-muted-foreground">PRN</p><p className="font-medium">{student.prn || "—"}</p></div>
              <div><p className="text-muted-foreground">Department</p><p className="font-medium">{student.department}</p></div>
              <div><p className="text-muted-foreground">Course</p><p className="font-medium">{student.course}</p></div>
              <div><p className="text-muted-foreground">Semester</p><p className="font-medium">{student.semester}</p></div>
              <div><p className="text-muted-foreground">Division / Roll</p><p className="font-medium">{student.division || "—"} / {student.rollNumber || "—"}</p></div>
              <div><p className="text-muted-foreground">Academic Year</p><p className="font-medium">{student.academicYear}</p></div>
              <div><p className="text-muted-foreground">Admission Date</p><p className="font-medium">{student.admissionDate || "—"}</p></div>
            </CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Email</p><p className="font-medium">{student.email || "—"}</p></div>
              <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{student.phone || "—"}</p></div>
              <div><p className="text-muted-foreground">Gender</p><p className="font-medium">{student.gender}</p></div>
              <div><p className="text-muted-foreground">DOB</p><p className="font-medium">{student.dateOfBirth || "—"}</p></div>
              <div className="col-span-2"><p className="text-muted-foreground">Address</p><p className="font-medium">{student.address || "—"}</p></div>
            </CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="personal" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Personal & Guardian Information</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div><p className="text-muted-foreground">Full Name</p><p className="font-medium">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ")}</p></div>
            <div><p className="text-muted-foreground">Guardian</p><p className="font-medium">{student.guardianName || "—"} ({student.guardianRelationship || "—"})</p></div>
            <div><p className="text-muted-foreground">Guardian Phone</p><p className="font-medium">{student.guardianPhone || "—"}</p></div>
            <div><p className="text-muted-foreground">Guardian Email</p><p className="font-medium">{student.guardianEmail || "—"}</p></div>
            <div className="sm:col-span-2"><p className="text-muted-foreground">Guardian Address</p><p className="font-medium">{student.guardianAddress || "—"}</p></div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="academic" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Enrollment History</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Academic Year</TableHead><TableHead>Course</TableHead><TableHead>Semester</TableHead><TableHead>Division</TableHead><TableHead>Roll No.</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {enrollments.length === 0 ? <TableRow><TableCell colSpan={6} className="h-20 text-center text-muted-foreground">No enrollment records.</TableCell></TableRow> : enrollments.map((e) => (
                    <TableRow key={e.id}><TableCell>{e.academicYear}</TableCell><TableCell>{e.course}</TableCell><TableCell>{e.semester}</TableCell><TableCell>{e.division || "—"}</TableCell><TableCell>{e.rollNumber || "—"}</TableCell><TableCell><StatusBadge status={e.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="attendance" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Attendance Records</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Date</TableHead><TableHead>Subject</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {attendanceRows.length === 0 ? <TableRow><TableCell colSpan={3} className="h-20 text-center text-muted-foreground">No attendance records.</TableCell></TableRow> : attendanceRows.map((a) => (
                    <TableRow key={a.id}><TableCell>{a.date}</TableCell><TableCell>{a.subject}</TableCell><TableCell><StatusBadge status={a.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="results" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Examinations & Results</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Exam</TableHead><TableHead>Subject</TableHead><TableHead>Marks</TableHead><TableHead>Grade</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {resultRows.length === 0 ? <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">No result records.</TableCell></TableRow> : resultRows.map((r) => (
                    <TableRow key={r.id}><TableCell>{r.examName}</TableCell><TableCell>{r.subject}</TableCell><TableCell>{r.marksObtained}/{r.maxMarks}</TableCell><TableCell>{r.grade}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="fees" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Fee Ledger</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Receipt</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Method</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paymentRows.length === 0 ? <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">No payment records.</TableCell></TableRow> : paymentRows.map((p) => (
                    <TableRow key={p.id}><TableCell className="font-medium">{p.receiptNo}</TableCell><TableCell>{p.paymentDate}</TableCell><TableCell>₹{p.amount.toLocaleString("en-IN")}</TableCell><TableCell>{p.method}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="documents" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Documents</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Uploaded</TableHead><TableHead>Size</TableHead></TableRow></TableHeader>
                <TableBody>
                  {docRows.length === 0 ? <TableRow><TableCell colSpan={4} className="h-20 text-center text-muted-foreground">No documents found for this student.</TableCell></TableRow> : docRows.map((d) => (
                    <TableRow key={d.id}><TableCell className="font-medium">{d.name}</TableCell><TableCell>{d.category}</TableCell><TableCell>{d.uploadedOn}</TableCell><TableCell>{d.size}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Edit Student</DialogTitle><DialogDescription>Update student record.</DialogDescription></DialogHeader>
          {form && (
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              <div className="space-y-2"><Label>First Name *</Label><Input value={form.firstName} onChange={(e)=>set("firstName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Last Name *</Label><Input value={form.lastName} onChange={(e)=>set("lastName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Student ID *</Label><Input value={form.studentId} onChange={(e)=>set("studentId", e.target.value)} /></div>
              <div className="space-y-2"><Label>PRN</Label><Input value={form.prn ?? ""} onChange={(e)=>set("prn", e.target.value)} /></div>
              <div className="space-y-2"><Label>Department</Label>
                <Select value={form.departmentId || undefined} onValueChange={(v)=>{ if(!v) return; const d=departments.find(x=>x.id===v); setForm((p)=>p?{...p,departmentId:v,department:d?.name ?? p.department}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Department" /></SelectTrigger>
                  <SelectContent><SelectGroup>{departments.map((d)=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Course</Label>
                <Select value={form.courseId || undefined} onValueChange={(v)=>{ if(!v) return; const c=courses.find(x=>x.id===v); const dep=departments.find(d=>d.id===c?.departmentId); setForm((p)=>p?{...p,courseId:v,course:c?.name ?? p.course,departmentId:c?.departmentId ?? p.departmentId,department:dep?.name ?? c?.department ?? p.department}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Course" /></SelectTrigger>
                  <SelectContent><SelectGroup>{courses.filter((c)=>!form.departmentId || c.departmentId===form.departmentId).map((c)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Academic Year</Label>
                <Select value={form.academicYearId || undefined} onValueChange={(v)=>{ if(!v) return; const ay=academicYears.find(x=>x.id===v); setForm((p)=>p?{...p,academicYearId:v,academicYear:ay?.name ?? p.academicYear}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Academic year" /></SelectTrigger>
                  <SelectContent><SelectGroup>{academicYears.map((a)=><SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Semester</Label><Input type="number" min={1} max={12} value={form.semester} onChange={(e)=>set("semester", Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Division</Label><Input value={form.division ?? ""} onChange={(e)=>set("division", e.target.value.toUpperCase())} /></div>
              <div className="space-y-2"><Label>Roll Number</Label><Input value={form.rollNumber ?? ""} onChange={(e)=>set("rollNumber", e.target.value)} /></div>
              <div className="space-y-2"><Label>Status</Label>
                <Select value={form.status} onValueChange={(v)=>{ if(v) set("status", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem><SelectItem value="Graduated">Graduated</SelectItem><SelectItem value="Withdrawn">Withdrawn</SelectItem></SelectGroup></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e)=>set("phone", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Email</Label><Input value={form.email} onChange={(e)=>set("email", e.target.value)} /></div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={()=>setEditOpen(false)}>Cancel</Button><Button onClick={saveEdit}>Save changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} title="Withdraw student?" description="This will mark the student as Withdrawn. No records are deleted." confirmLabel="Withdraw" onConfirm={doWithdraw} />
    </div>
  )
}







