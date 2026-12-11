"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Examination, ExaminationSubjectSchedule } from "@/lib/mock-data"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, ClipboardList, FilePenLine, Hourglass } from "lucide-react"
import Link from "next/link"

function examOverallStatus(e: Examination): "Draft" | "Scheduled" | "Planned" | "Ongoing" | "Completed" {
  if (e.status === "Draft" || e.status === "Scheduled" || e.status === "Ongoing" || e.status === "Completed") {
    if (e.status === "Scheduled") return "Scheduled"
    return e.status as "Draft" | "Scheduled" | "Ongoing" | "Completed"
  }
  return "Planned"
}

export default function ExaminationsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty"]}>
      <Inner />
    </RoleGate>
  )
}

function Inner() {
  const { examinations, setExaminations, examSchedules, setExamSchedules, courses, departments, academicYears, subjects, faculty, uid } = useData()
  const [open, setOpen] = React.useState(false)
  const [detail, setDetail] = React.useState<Examination | null>(null)
  const [form, setForm] = React.useState({
    name: "",
    type: "Mid-Sem",
    academicYearId: "",
    courseId: "",
    semester: "4",
    divisions: "A",
    startDate: "",
    endDate: "",
    instructions: "",
    status: "Draft" as "Draft" | "Planned" | "Scheduled" | "Ongoing" | "Completed",
  })

  const [schedForm, setSchedForm] = React.useState({
    subjectId: "",
    examDate: "",
    startTime: "",
    endTime: "",
    room: "",
    maxMarks: "50",
    passingMarks: "20",
    invigilator: "",
  })

  const currentAY = academicYears.find((a) => a.isCurrent) ?? academicYears[0]

  React.useEffect(() => {
    if (!form.academicYearId && currentAY) setForm((p) => ({ ...p, academicYearId: currentAY.id }))
  }, [currentAY?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const courseOptions = courses.filter((c) => c.status === "Active")
  const selectedCourse = courses.find((c) => c.id === form.courseId)
  const subjectOptions = subjects.filter((s) => {
    if (form.courseId && s.courseId !== form.courseId && s.course !== selectedCourse?.name) return false
    if (form.semester && String(s.semester) !== String(form.semester)) return false
    return true
  })

  const upcoming = examinations.filter((e) => e.status === "Scheduled" || e.status === "Planned" || e.status === "Draft").length
  const ongoing = examinations.filter((e) => e.status === "Ongoing").length
  const completed = examinations.filter((e) => e.status === "Completed").length
  const marksPending = examSchedules.filter((s) => s.marksEntryStatus !== "Submitted").length

  function addExam() {
    if (!form.name.trim() || !form.courseId || !form.semester || !form.startDate) {
      toast.error("Name, course, semester, and start date are required.")
      return
    }
    const course = courses.find((c) => c.id === form.courseId)
    const ay = academicYears.find((a) => a.id === form.academicYearId)
    const dept = departments.find((d) => d.id === (course?.departmentId ?? ""))
    const divisions = form.divisions
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean)
    const exam: Examination = {
      id: uid("ex"),
      name: form.name.trim(),
      type: form.type,
      academicYearId: ay?.id,
      academicYear: ay?.name,
      courseId: course?.id,
      course: course?.name ?? "",
      departmentId: dept?.id ?? course?.departmentId,
      department: dept?.name ?? course?.department,
      semester: Number(form.semester) || 0,
      subject: subjectOptions[0]?.name ?? "General",
      examDate: form.startDate,
      startDate: form.startDate,
      endDate: form.endDate || form.startDate,
      maxMarks: 0,
      passingMarks: 0,
      status: form.status,
      divisions: divisions.length ? divisions : ["A"],
      instructions: form.instructions.trim() || undefined,
    }
    setExaminations((p) => [exam, ...p])
    toast.success("Examination created.")
    setOpen(false)
    setForm({
      name: "",
      type: "Mid-Sem",
      academicYearId: currentAY?.id ?? "",
      courseId: "",
      semester: "4",
      divisions: "A",
      startDate: "",
      endDate: "",
      instructions: "",
      status: "Draft",
    })
  }

  function updateExamStatus(id: string, status: Examination["status"]) {
    setExaminations((p) => p.map((e) => (e.id === id ? { ...e, status } : e)))
    toast.success("Examination status updated.")
  }

  function addScheduleRow(ex: Examination) {
    if (!schedForm.examDate) {
      toast.error("Exam date is required for schedule row.")
      return
    }
    const subj = subjects.find((s) => s.id === schedForm.subjectId)
    const row: ExaminationSubjectSchedule = {
      id: uid("es"),
      examinationId: ex.id,
      subjectId: subj?.id,
      subject: subj?.name ?? "Subject",
      courseId: ex.courseId,
      course: ex.course,
      semester: ex.semester,
      examDate: schedForm.examDate,
      startTime: schedForm.startTime || undefined,
      endTime: schedForm.endTime || undefined,
      room: schedForm.room || undefined,
      maxMarks: Number(schedForm.maxMarks) || 0,
      passingMarks: Number(schedForm.passingMarks) || 0,
      invigilator: schedForm.invigilator || undefined,
      marksEntryStatus: "Pending",
    }
    setExamSchedules((p) => [...p, row])
    setSchedForm({ subjectId: "", examDate: "", startTime: "", endTime: "", room: "", maxMarks: "50", passingMarks: "20", invigilator: "" })
    toast.success("Schedule row added.")
  }

  function updateScheduleStatus(id: string, marksEntryStatus: ExaminationSubjectSchedule["marksEntryStatus"]) {
    setExamSchedules((p) => p.map((s) => (s.id === id ? { ...s, marksEntryStatus } : s)))
    toast.success("Marks entry status updated.")
  }

  const schedulesForDetail = detail ? examSchedules.filter((s) => s.examinationId === detail.id) : []

  return (
    <div className="space-y-6">
      <PageHeader title="Examinations" description="Create examinations, manage subject schedules, and track marks-entry readiness." actionLabel="Create Examination" onAction={() => setOpen(true)} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardDescription>Upcoming Examinations</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><CalendarDays className="size-5 text-muted-foreground" />{upcoming}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Draft / Planned / Scheduled</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Ongoing</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><Hourglass className="size-5 text-muted-foreground" />{ongoing}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Currently running</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Completed</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><ClipboardList className="size-5 text-muted-foreground" />{completed}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Finished exams</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Marks Pending Entry</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><FilePenLine className="size-5 text-muted-foreground" />{marksPending}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground"><Link className="underline underline-offset-4" href="/principal-dashboard/results">Go to Results</Link></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Examinations</CardTitle>
          <CardDescription>All examinations (mock data). Click a row to view details and manage subject schedules.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {examinations.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No examinations found.</TableCell></TableRow>
                ) : examinations.map((e) => (
                  <TableRow key={e.id} className="cursor-pointer" onClick={() => setDetail(e)}>
                    <TableCell className="font-medium">
                      <div>{e.name}</div>
                      <div className="text-xs text-muted-foreground">{e.type}</div>
                    </TableCell>
                    <TableCell>{e.course}</TableCell>
                    <TableCell>{e.semester}</TableCell>
                    <TableCell>{e.startDate ?? e.examDate}</TableCell>
                    <TableCell><StatusBadge status={examOverallStatus(e)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Create Examination</SheetTitle>
            <SheetDescription>Add an examination record (mock, frontend only).</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 p-4">
            <div className="space-y-1.5"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Mid Semester Examination" /></div>
            <div className="space-y-1.5"><Label>Exam Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v ?? "Mid-Sem" }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="Mid-Sem">Mid-Sem</SelectItem>
                  <SelectItem value="End-Sem">End-Sem</SelectItem>
                  <SelectItem value="Unit Test">Unit Test</SelectItem>
                  <SelectItem value="Practical">Practical</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Academic Year</Label>
              <Select value={form.academicYearId || "__none__"} onValueChange={(v) => setForm((p) => ({ ...p, academicYearId: v === "__none__" ? "" : (v ?? "") }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="__none__">Select year</SelectItem>
                  {academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.isCurrent ? " (Current)" : ""}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Course</Label>
              <Select value={form.courseId || "__none__"} onValueChange={(v) => setForm((p) => ({ ...p, courseId: v === "__none__" ? "" : (v ?? "") }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="__none__">Select course</SelectItem>
                  {courseOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Semester</Label>
              <Select value={form.semester} onValueChange={(v) => setForm((p) => ({ ...p, semester: v ?? "1" }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  {Array.from({ length: selectedCourse?.totalSemesters ?? 8 }, (_, i) => i + 1).map((n) => <SelectItem key={n} value={String(n)}>Semester {n}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Applicable Divisions (comma separated)</Label><Input value={form.divisions} onChange={(e) => setForm((p) => ({ ...p, divisions: e.target.value }))} placeholder="A, B" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Instructions</Label><Textarea value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} placeholder="Exam instructions..." /></div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: (v ?? "Draft") as typeof p.status }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Planned">Planned</SelectItem>
                  <SelectItem value="Scheduled">Scheduled</SelectItem>
                  <SelectItem value="Ongoing">Ongoing</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1" onClick={addExam}>Create</Button>
              <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{detail?.name ?? "Examination"}</SheetTitle>
            <SheetDescription>Overview, schedule, and marks-entry status.</SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="space-y-6 p-4">
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div><span className="text-muted-foreground">Type:</span> {detail.type}</div>
                <div><span className="text-muted-foreground">Course:</span> {detail.course}</div>
                <div><span className="text-muted-foreground">Semester:</span> {detail.semester}</div>
                <div><span className="text-muted-foreground">Academic Year:</span> {detail.academicYear ?? "—"}</div>
                <div><span className="text-muted-foreground">Divisions:</span> {(detail.divisions ?? []).join(", ") || "—"}</div>
                <div><span className="text-muted-foreground">Start:</span> {detail.startDate ?? detail.examDate}</div>
                <div><span className="text-muted-foreground">End:</span> {detail.endDate ?? "—"}</div>
                <div className="flex items-center gap-2"><span className="text-muted-foreground">Status:</span>
                  <Select value={detail.status} onValueChange={(v) => { if (!v) return; updateExamStatus(detail.id, v as Examination["status"]); setDetail((p) => p ? { ...p, status: v as Examination["status"] } : p) }}>
                    <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="Draft">Draft</SelectItem>
                      <SelectItem value="Planned">Planned</SelectItem>
                      <SelectItem value="Scheduled">Scheduled</SelectItem>
                      <SelectItem value="Ongoing">Ongoing</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
              {detail.instructions && <div className="text-sm"><span className="text-muted-foreground">Instructions:</span> <p className="mt-1">{detail.instructions}</p></div>}

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Subject Schedule</h3>
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>Subject</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Room</TableHead>
                        <TableHead>Marks</TableHead>
                        <TableHead>Invigilator</TableHead>
                        <TableHead>Marks Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schedulesForDetail.length === 0 ? (
                        <TableRow><TableCell colSpan={7} className="h-20 text-center text-muted-foreground">No schedule rows.</TableCell></TableRow>
                      ) : schedulesForDetail.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">{s.subject}</TableCell>
                          <TableCell>{s.examDate}</TableCell>
                          <TableCell>{s.startTime && s.endTime ? `${s.startTime}-${s.endTime}` : "—"}</TableCell>
                          <TableCell>{s.room ?? "—"}</TableCell>
                          <TableCell>{s.maxMarks}/{s.passingMarks}</TableCell>
                          <TableCell>{s.invigilator ?? "—"}</TableCell>
                          <TableCell>
                            <Select value={s.marksEntryStatus} onValueChange={(v) => { if (v) updateScheduleStatus(s.id, v as ExaminationSubjectSchedule["marksEntryStatus"]) }}>
                              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                              <SelectContent><SelectGroup>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="In Progress">In Progress</SelectItem>
                                <SelectItem value="Submitted">Submitted</SelectItem>
                              </SelectGroup></SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="rounded-lg border p-3 space-y-3">
                  <div className="text-sm font-medium">Add Schedule Row</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label>Subject</Label>
                      <Select value={schedForm.subjectId || "__none__"} onValueChange={(v) => setSchedForm((p) => ({ ...p, subjectId: v === "__none__" ? "" : (v ?? "") }))}>
                        <SelectTrigger className="w-full"><SelectValue placeholder="Subject" /></SelectTrigger>
                        <SelectContent><SelectGroup>
                          <SelectItem value="__none__">Select subject</SelectItem>
                          {subjects.filter((s) => s.courseId === detail.courseId || s.course === detail.course).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                        </SelectGroup></SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><Label>Exam Date</Label><Input type="date" value={schedForm.examDate} onChange={(e) => setSchedForm((p) => ({ ...p, examDate: e.target.value }))} /></div>
                    <div className="space-y-1.5"><Label>Start Time</Label><Input type="time" value={schedForm.startTime} onChange={(e) => setSchedForm((p) => ({ ...p, startTime: e.target.value }))} /></div>
                    <div className="space-y-1.5"><Label>End Time</Label><Input type="time" value={schedForm.endTime} onChange={(e) => setSchedForm((p) => ({ ...p, endTime: e.target.value }))} /></div>
                    <div className="space-y-1.5"><Label>Room</Label><Input value={schedForm.room} onChange={(e) => setSchedForm((p) => ({ ...p, room: e.target.value }))} placeholder="C-201" /></div>
                    <div className="space-y-1.5"><Label>Invigilator</Label><Input value={schedForm.invigilator} onChange={(e) => setSchedForm((p) => ({ ...p, invigilator: e.target.value }))} placeholder="Faculty name" /></div>
                    <div className="space-y-1.5"><Label>Max Marks</Label><Input type="number" value={schedForm.maxMarks} onChange={(e) => setSchedForm((p) => ({ ...p, maxMarks: e.target.value }))} /></div>
                    <div className="space-y-1.5"><Label>Passing Marks</Label><Input type="number" value={schedForm.passingMarks} onChange={(e) => setSchedForm((p) => ({ ...p, passingMarks: e.target.value }))} /></div>
                  </div>
                  <Button size="sm" onClick={() => addScheduleRow(detail)}>Add Row</Button>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">Marks entry is handled on the <Link className="underline underline-offset-4" href="/principal-dashboard/results">Results</Link> page.</div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
