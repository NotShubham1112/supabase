"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { AttendanceRecord } from "@/lib/mock-data"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { RoleGate } from "@/components/erp/role-gate"
import { useRole } from "@/components/erp/role-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, CheckCircle2, Clock, Percent, TriangleAlert, Users } from "lucide-react"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
type Status = "Present" | "Absent" | "Late"
const STATUS_OPTIONS: Status[] = ["Present", "Absent", "Late"]

function pct(attended: number, conducted: number) {
  if (conducted <= 0) return 0
  return Math.round((attended / conducted) * 100)
}
function dayName(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00")
  if (Number.isNaN(d.getTime())) return ""
  return DAY_NAMES[d.getDay()]
}
function sessionKey(r: Pick<AttendanceRecord, "sessionDate" | "date" | "course" | "subject" | "division" | "lecture" | "semester">) {
  return [r.sessionDate ?? r.date, r.course, r.semester, r.division ?? "", r.subject, r.lecture ?? ""].join("|")
}
function attendedCount(status: Status) { return status === "Present" || status === "Late" ? 1 : 0 }

export default function AttendancePage() {
  return <RoleGate allow={["Principal", "Administrator", "Faculty"]}><Inner /></RoleGate>
}

function Inner() {
  const { role } = useRole()
  const { attendance, setAttendance, students, courses, subjects, departments, academicYears, timetable, faculty, uid } = useData()

  // shared filters / mark form
  const currentAY = academicYears.find((a) => a.isCurrent) ?? academicYears[0]
  const [ayId, setAyId] = React.useState(currentAY?.id ?? "")
  const [deptId, setDeptId] = React.useState("")
  const [courseId, setCourseId] = React.useState("")
  const [semester, setSemester] = React.useState("")
  const [division, setDivision] = React.useState("")
  const [subjectId, setSubjectId] = React.useState("")
  const [sessionDate, setSessionDate] = React.useState("2026-12-05")
  const [lecture, setLecture] = React.useState("")
  const [threshold, setThreshold] = React.useState(75)

  // roster marks (draft)
  const [draft, setDraft] = React.useState<Record<string, Status>>({})
  const [loadedKey, setLoadedKey] = React.useState("")

  // record filters
  const [recordDate, setRecordDate] = React.useState("all")
  const [recordCourse, setRecordCourse] = React.useState("all")
  const [recordSubject, setRecordSubject] = React.useState("all")
  const [recordDivision, setRecordDivision] = React.useState("all")

  // student report
  const [reportStudentId, setReportStudentId] = React.useState("")

  const selectedAY = academicYears.find((a) => a.id === ayId)
  const deptOptions = departments
  const courseOptions = courses.filter((c) => !deptId || c.departmentId === deptId || c.department === departments.find((d) => d.id === deptId)?.name)
  const selectedCourse = courses.find((c) => c.id === courseId)
  const subjectOptions = subjects.filter((s) => {
    if (courseId && s.courseId !== courseId && s.course !== selectedCourse?.name) return false
    if (semester && String(s.semester) !== semester) return false
    return true
  })
  const selectedSubject = subjects.find((s) => s.id === subjectId)
  const selectedDept = departments.find((d) => d.id === deptId) ?? departments.find((d) => d.id === selectedCourse?.departmentId)

  // derive divisions from students/timetable for selected course+semester
  const divisionOptions = React.useMemo(() => {
    const set = new Set<string>()
    students.forEach((s) => {
      if (courseId && s.courseId !== courseId && s.course !== selectedCourse?.name) return
      if (semester && String(s.semester) !== semester) return
      if (s.division) set.add(s.division)
    })
    timetable.forEach((t) => {
      if (courseId && t.courseId !== courseId && t.course !== selectedCourse?.name) return
      if (semester && String(t.semester) !== semester) return
      const div = t.division || t.section
      if (div) set.add(div)
    })
    if (set.size === 0) ["A", "B", "C"].forEach((d) => set.add(d))
    return Array.from(set).sort()
  }, [students, timetable, courseId, semester, selectedCourse?.name])

  // roster: students for selected class
  const roster = React.useMemo(() => {
    return students.filter((s) => {
      if (s.status === "Withdrawn") return false
      if (courseId && s.courseId !== courseId && s.course !== selectedCourse?.name) return false
      if (deptId && s.departmentId !== deptId && s.department !== selectedDept?.name) return false
      if (semester && String(s.semester) !== semester) return false
      if (division && (s.division ?? "") !== division) return false
      return true
    }).sort((a, b) => (a.rollNumber ?? a.studentId).localeCompare(b.rollNumber ?? b.studentId))
  }, [students, courseId, selectedCourse?.name, deptId, selectedDept?.name, semester, division])

  // timetable slots for selected class/day (for lecture picker / stats)
  const day = dayName(sessionDate)
  const daySlots = React.useMemo(() => {
    return timetable.filter((t) => {
      if ((t.status ?? "Active") === "Cancelled") return false
      if (ayId && t.academicYearId && t.academicYearId !== ayId) return false
      if (courseId && t.courseId !== courseId && t.course !== selectedCourse?.name) return false
      if (semester && String(t.semester) !== semester) return false
      if (division && (t.division || t.section || "") !== division) return false
      if (day && t.day !== day) return false
      return true
    }).sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [timetable, ayId, courseId, selectedCourse?.name, semester, division, day])

  const lectureOptions = React.useMemo(() => {
    const opts = daySlots.map((t) => ({
      value: `${t.startTime}-${t.endTime}`,
      label: `${t.startTime}-${t.endTime} • ${t.subject}${t.room ? ` (${t.room})` : ""}`,
      subjectId: t.subjectId,
      subjectName: t.subject,
    }))
    // also allow manual entry sentinel
    return opts
  }, [daySlots])

  // when lecture chosen from timetable, auto-pick subject if it matches
  React.useEffect(() => {
    if (!lecture) return
    const slot = daySlots.find((t) => `${t.startTime}-${t.endTime}` === lecture)
    if (slot) {
      if (slot.subjectId) setSubjectId(slot.subjectId)
      else {
        const byName = subjects.find((s) => s.name === slot.subject && (!courseId || s.courseId === courseId || s.course === selectedCourse?.name))
        if (byName) setSubjectId(byName.id)
      }
    }
  }, [lecture, daySlots, subjects, courseId, selectedCourse?.name])

  // auto-pick course/semester when department changes
  React.useEffect(() => {
    if (courseId && deptId) {
      const c = courses.find((x) => x.id === courseId)
      if (c && c.departmentId && c.departmentId !== deptId) { setCourseId(""); setSubjectId("") }
    }
  }, [deptId, courseId, courses])

  // keep subject valid
  React.useEffect(() => {
    if (!subjectId) return
    const ok = subjectOptions.some((s) => s.id === subjectId)
    if (!ok) setSubjectId("")
  }, [subjectOptions, subjectId])

  // default division
  React.useEffect(() => {
    if (!division && divisionOptions.length > 0) setDivision(divisionOptions[0])
    else if (division && !divisionOptions.includes(division)) setDivision(divisionOptions[0] ?? "")
  }, [divisionOptions, division])

  // default semester based on course
  React.useEffect(() => {
    if (!semester && selectedCourse) setSemester(String(Math.min(4, selectedCourse.totalSemesters || 1)))
  }, [selectedCourse, semester])

  const selectedSessionKey = React.useMemo(() => {
    const courseName = selectedCourse?.name ?? ""
    const subjectName = selectedSubject?.name ?? ""
    return sessionKey({ sessionDate, date: sessionDate, course: courseName, subject: subjectName, division, lecture, semester: Number(semester) || 0 })
  }, [sessionDate, selectedCourse?.name, selectedSubject?.name, division, lecture, semester])

  // load existing marks into draft when user clicks Load
  function loadRoster() {
    if (!courseId || !semester || !division || !subjectId || !sessionDate || !lecture) {
      toast.error("Select academic year context, course, semester, division, subject, date, and lecture.")
      return
    }
    const courseName = selectedCourse?.name ?? ""
    const subjectName = selectedSubject?.name ?? ""
    const existing = attendance.filter((a) =>
      (a.sessionDate ?? a.date) === sessionDate &&
      (a.courseId === courseId || a.course === courseName) &&
      Number(a.semester) === Number(semester) &&
      (a.division ?? "") === division &&
      (a.subjectId === subjectId || a.subject === subjectName) &&
      (a.lecture ?? "") === lecture
    )
    const next: Record<string, Status> = {}
    for (const s of roster) {
      const found = existing.find((a) => a.studentId === s.studentId || a.studentName === `${s.firstName} ${s.lastName}`)
      next[s.studentId] = found?.status ?? "Present"
    }
    setDraft(next)
    setLoadedKey(selectedSessionKey)
    if (existing.length > 0) toast.success(`Loaded existing attendance for ${existing.length} student(s). You can edit and save.`)
    else toast.success(`Roster loaded for ${roster.length} student(s). Mark attendance and save.`)
  }

  function markAll(status: Status) {
    const next: Record<string, Status> = {}
    for (const s of roster) next[s.studentId] = status
    setDraft(next)
  }

  function setMark(studentId: string, status: Status) {
    setDraft((p) => ({ ...p, [studentId]: status }))
  }

  function saveAttendance() {
    if (!loadedKey || loadedKey !== selectedSessionKey) {
      toast.error("Load the roster for the selected session before saving.")
      return
    }
    if (roster.length === 0) { toast.error("No students in the selected class/division."); return }
    const ay = selectedAY
    const course = selectedCourse
    const subject = selectedSubject
    const dept = selectedDept ?? departments.find((d) => d.id === course?.departmentId)
    const marker = role === "Faculty" ? (faculty.find((f) => f.department === (dept?.name ?? ""))?.name ?? "Faculty") : role
    const nowSessionDate = sessionDate
    const nextRecords: AttendanceRecord[] = roster.map((s) => {
      const name = `${s.firstName} ${s.lastName}`.trim()
      const existing = attendance.find((a) =>
        (a.sessionDate ?? a.date) === nowSessionDate &&
        (a.courseId === course?.id || a.course === course?.name) &&
        Number(a.semester) === Number(semester) &&
        (a.division ?? "") === division &&
        (a.subjectId === subject?.id || a.subject === subject?.name) &&
        (a.lecture ?? "") === lecture &&
        (a.studentId === s.studentId || a.studentName === name)
      )
      return {
        id: existing?.id ?? uid("att"),
        date: nowSessionDate,
        sessionDate: nowSessionDate,
        academicYearId: ay?.id,
        academicYear: ay?.name,
        departmentId: dept?.id ?? course?.departmentId,
        department: dept?.name ?? course?.department ?? s.department,
        courseId: course?.id,
        course: course?.name ?? s.course,
        semester: Number(semester) || s.semester,
        division,
        subjectId: subject?.id,
        subject: subject?.name ?? "",
        lecture,
        studentId: s.studentId,
        studentName: name,
        status: draft[s.studentId] ?? "Present",
        markedBy: existing?.markedBy ?? marker,
      }
    })

    setAttendance((prev) => {
      const kept = prev.filter((a) => {
        const sameSession = (a.sessionDate ?? a.date) === nowSessionDate &&
          (a.courseId === course?.id || a.course === course?.name) &&
          Number(a.semester) === Number(semester) &&
          (a.division ?? "") === division &&
          (a.subjectId === subject?.id || a.subject === subject?.name) &&
          (a.lecture ?? "") === lecture
        return !sameSession
      })
      return [...nextRecords, ...kept]
    })
    toast.success(`Attendance saved for ${nextRecords.length} student(s).`)
  }
  // --- derived stats / reports ---
  const sessionsAll = React.useMemo(() => {
    const map = new Map<string, AttendanceRecord>()
    for (const r of attendance) {
      const k = sessionKey(r)
      if (!map.has(k)) map.set(k, r)
    }
    return Array.from(map.values())
  }, [attendance])

  const today = sessionDate || "2026-12-05"
  const todayDay = dayName(today)
  const scheduledToday = timetable.filter((t) => (t.status ?? "Active") !== "Cancelled" && t.day === todayDay)
  const sessionsMarkedToday = new Set(attendance.filter((a) => (a.sessionDate ?? a.date) === today).map((a) => sessionKey(a))).size
  const sessionsPendingToday = Math.max(0, scheduledToday.length - sessionsMarkedToday)
  const overallPresent = attendance.filter((a) => a.status === "Present" || a.status === "Late").length
  const overallPct = pct(overallPresent, attendance.length)

  // defaulters by subject (student x subject below threshold)
  const subjectDefaulters = React.useMemo(() => {
    const map = new Map<string, { studentId: string; studentName: string; course: string; subject: string; attended: number; conducted: number }>()
    for (const r of attendance) {
      const key = `${r.studentId}|${r.subject}|${r.course}`
      const entry = map.get(key) ?? { studentId: r.studentId, studentName: r.studentName, course: r.course, subject: r.subject, attended: 0, conducted: 0 }
      entry.conducted += 1
      entry.attended += attendedCount(r.status)
      map.set(key, entry)
    }
    return Array.from(map.values()).map((e) => ({ ...e, percentage: pct(e.attended, e.conducted) })).filter((e) => e.percentage < threshold).sort((a, b) => a.percentage - b.percentage)
  }, [attendance, threshold])

  // overall defaulters (student overall across subjects)
  const overallDefaulters = React.useMemo(() => {
    const map = new Map<string, { studentId: string; studentName: string; course: string; attended: number; conducted: number }>()
    for (const r of attendance) {
      const key = `${r.studentId}|${r.course}`
      const entry = map.get(key) ?? { studentId: r.studentId, studentName: r.studentName, course: r.course, attended: 0, conducted: 0 }
      entry.conducted += 1
      entry.attended += attendedCount(r.status)
      map.set(key, entry)
    }
    return Array.from(map.values()).map((e) => ({ ...e, percentage: pct(e.attended, e.conducted) })).filter((e) => e.percentage < threshold).sort((a, b) => a.percentage - b.percentage)
  }, [attendance, threshold])

  const recordsFiltered = attendance.filter((r) => {
    if (recordDate !== "all" && (r.sessionDate ?? r.date) !== recordDate) return false
    if (recordCourse !== "all" && r.course !== recordCourse && r.courseId !== recordCourse) return false
    if (recordSubject !== "all" && r.subject !== recordSubject && r.subjectId !== recordSubject) return false
    if (recordDivision !== "all" && (r.division ?? "") !== recordDivision) return false
    return true
  }).sort((a, b) => (b.sessionDate ?? b.date).localeCompare(a.sessionDate ?? a.date) || a.studentName.localeCompare(b.studentName))

  const recordDates = Array.from(new Set(attendance.map((a) => a.sessionDate ?? a.date))).sort().reverse()
  const recordCourses = Array.from(new Set(attendance.map((a) => a.course))).sort()
  const recordSubjects = Array.from(new Set(attendance.map((a) => a.subject))).sort()
  const recordDivisions = Array.from(new Set(attendance.map((a) => a.division ?? "").filter(Boolean))).sort()

  // subject-wise report
  const subjectReport = React.useMemo(() => {
    const map = new Map<string, { subject: string; course: string; sessions: Set<string>; present: number; absent: number; late: number; conducted: number }>()
    for (const r of attendance) {
      const key = `${r.course}|${r.subject}`
      const entry = map.get(key) ?? { subject: r.subject, course: r.course, sessions: new Set<string>(), present: 0, absent: 0, late: 0, conducted: 0 }
      entry.sessions.add(sessionKey(r))
      entry.conducted += 1
      if (r.status === "Present") entry.present += 1
      if (r.status === "Absent") entry.absent += 1
      if (r.status === "Late") entry.late += 1
      map.set(key, entry)
    }
    return Array.from(map.values()).map((e) => {
      const attended = e.present + e.late
      return { subject: e.subject, course: e.course, sessions: e.sessions.size, conducted: e.conducted, present: e.present, absent: e.absent, late: e.late, percentage: pct(attended, e.conducted) }
    }).sort((a, b) => a.course.localeCompare(b.course) || a.subject.localeCompare(b.subject))
  }, [attendance])

  // student attendance report
  const reportStudent = students.find((s) => s.studentId === reportStudentId) ?? students[0]
  const reportStudentRows = React.useMemo(() => {
    if (!reportStudent) return []
    const map = new Map<string, { subject: string; attended: number; conducted: number }>()
    for (const r of attendance.filter((a) => a.studentId === reportStudent.studentId || a.studentName === `${reportStudent.firstName} ${reportStudent.lastName}`)) {
      const entry = map.get(r.subject) ?? { subject: r.subject, attended: 0, conducted: 0 }
      entry.conducted += 1
      entry.attended += attendedCount(r.status)
      map.set(r.subject, entry)
    }
    return Array.from(map.values()).map((e) => ({ ...e, percentage: pct(e.attended, e.conducted) })).sort((a, b) => a.subject.localeCompare(b.subject))
  }, [attendance, reportStudent])
  const reportOverall = React.useMemo(() => {
    const attended = reportStudentRows.reduce((s, r) => s + r.attended, 0)
    const conducted = reportStudentRows.reduce((s, r) => s + r.conducted, 0)
    return { attended, conducted, percentage: pct(attended, conducted) }
  }, [reportStudentRows])

  React.useEffect(() => { if (!reportStudentId && students.length > 0) setReportStudentId(students[0].studentId) }, [reportStudentId, students])

  function updateRecordStatus(id: string, status: Status) {
    setAttendance((prev) => prev.map((r) => r.id === id ? { ...r, status } : r))
    toast.success("Attendance record updated.")
  }

  const canMark = role === "Principal" || role === "Administrator" || role === "Faculty"

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description="Lecture/session-based attendance. Percentage is calculated per subject as classes attended / classes conducted." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card><CardHeader className="pb-2"><CardDescription>Today&apos;s Scheduled Lectures</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><CalendarDays className="size-5 text-muted-foreground" />{scheduledToday.length}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">{todayDay || "Select date"} • from timetable</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Sessions Marked</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><CheckCircle2 className="size-5 text-muted-foreground" />{sessionsMarkedToday}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Marked for {today}</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Sessions Pending</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><Clock className="size-5 text-muted-foreground" />{sessionsPendingToday}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Scheduled minus marked (today)</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Overall Attendance %</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><Percent className="size-5 text-muted-foreground" />{overallPct}%</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Present+Late across records</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Below Threshold</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><TriangleAlert className="size-5 text-muted-foreground" />{overallDefaulters.length}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Students overall below {threshold}%</CardContent></Card>
      </div>

      <Tabs defaultValue="mark">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="records">Attendance Records</TabsTrigger>
          <TabsTrigger value="student">Student Attendance</TabsTrigger>
          <TabsTrigger value="subject">Subject-wise Reports</TabsTrigger>
          <TabsTrigger value="defaulters">Defaulter List</TabsTrigger>
        </TabsList>
        <TabsContent value="mark" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Mark Session Attendance</CardTitle>
              <CardDescription>Select class context and lecture session, load roster, mark attendance, then save. Editing an existing session is allowed (authorized staff/faculty workflow).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-1.5"><Label>Academic Year</Label>
                  <Select value={ayId || "__none__"} onValueChange={(v) => setAyId(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select year" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select academic year</SelectItem>
                      {academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.isCurrent ? " (Current)" : ""}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Department</Label>
                  <Select value={deptId || "__all__"} onValueChange={(v) => setDeptId(!v || v === "__all__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="All departments" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__all__">All departments</SelectItem>
                      {deptOptions.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Course</Label>
                  <Select value={courseId || "__none__"} onValueChange={(v) => { const val = !v || v === "__none__" ? "" : v; setCourseId(val); const c = courses.find(x=>x.id===val); if (c?.departmentId) setDeptId(c.departmentId) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select course</SelectItem>
                      {courseOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Semester</Label>
                  <Select value={semester || "__none__"} onValueChange={(v) => setSemester(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Semester" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select semester</SelectItem>
                      {Array.from({ length: selectedCourse?.totalSemesters ?? 8 }, (_, i) => i + 1).map((n) => <SelectItem key={n} value={String(n)}>Semester {n}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Division</Label>
                  <Select value={division || "__none__"} onValueChange={(v) => setDivision(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Division" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select division</SelectItem>
                      {divisionOptions.map((d) => <SelectItem key={d} value={d}>Division {d}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Subject</Label>
                  <Select value={subjectId || "__none__"} onValueChange={(v) => setSubjectId(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select subject</SelectItem>
                      {subjectOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Session Date</Label>
                  <Input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} />
                  <p className="text-xs text-muted-foreground">{day || "Invalid date"}</p>
                </div>
                <div className="space-y-1.5"><Label>Lecture / Period</Label>
                  <Select value={lecture || "__none__"} onValueChange={(v) => setLecture(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select lecture" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select lecture</SelectItem>
                      {lectureOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      {/* fallback manual slots */}
                      {!lectureOptions.some(o=>o.value==="09:00-10:00") && <SelectItem value="09:00-10:00">09:00-10:00</SelectItem>}
                      {!lectureOptions.some(o=>o.value==="10:00-11:00") && <SelectItem value="10:00-11:00">10:00-11:00</SelectItem>}
                      {!lectureOptions.some(o=>o.value==="11:00-12:00") && <SelectItem value="11:00-12:00">11:00-12:00</SelectItem>}
                      {!lectureOptions.some(o=>o.value==="14:00-15:00") && <SelectItem value="14:00-15:00">14:00-15:00</SelectItem>}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={loadRoster}><Users className="size-4 mr-2" />Load Roster</Button>
                <Button variant="outline" onClick={() => markAll("Present")} disabled={roster.length===0 || loadedKey !== selectedSessionKey}>Mark All Present</Button>
                <Button variant="outline" onClick={() => markAll("Absent")} disabled={roster.length===0 || loadedKey !== selectedSessionKey}>Mark All Absent</Button>
                <div className="ml-auto text-sm text-muted-foreground">{roster.length} student(s) in selected class {loadedKey === selectedSessionKey && loadedKey ? "• roster loaded" : ""}</div>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Roll / ID</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead className="hidden md:table-cell">Course</TableHead>
                      <TableHead className="hidden md:table-cell">Div</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roster.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Select class filters to load students.</TableCell></TableRow>
                    ) : roster.map((s) => {
                      const name = `${s.firstName} ${s.lastName}`
                      const value = draft[s.studentId] ?? "Present"
                      const loaded = loadedKey === selectedSessionKey
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">{s.rollNumber ?? s.studentId}</TableCell>
                          <TableCell><div className="font-medium">{name}</div><div className="text-xs text-muted-foreground">{s.studentId}</div></TableCell>
                          <TableCell className="hidden md:table-cell">{s.course}</TableCell>
                          <TableCell className="hidden md:table-cell">{s.division ?? "—"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Select value={loaded ? value : "__"} onValueChange={(v) => { if (v && v !== "__") setMark(s.studentId, v as Status) }} disabled={!loaded}>
                                <SelectTrigger className="w-[140px]"><SelectValue placeholder="Load roster" /></SelectTrigger>
                                <SelectContent><SelectGroup>
                                  {!loaded && <SelectItem value="__">Load roster</SelectItem>}
                                  {STATUS_OPTIONS.map((st) => <SelectItem key={st} value={st}>{st}</SelectItem>)}
                                </SelectGroup></SelectContent>
                              </Select>
                              {loaded && <StatusBadge status={value} />}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={saveAttendance} disabled={!canMark || loadedKey !== selectedSessionKey}>Save Attendance</Button>
                <p className="text-xs text-muted-foreground">Saves/updates records for this session in local demo state. Existing session records can be edited by loading and saving again.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="records" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Records</CardTitle>
              <CardDescription>Lecture/session records. Filter and correct status where authorized.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1.5"><Label>Date</Label>
                  <Select value={recordDate} onValueChange={(v)=>setRecordDate(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All dates</SelectItem>
                      {recordDates.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Course</Label>
                  <Select value={recordCourse} onValueChange={(v)=>setRecordCourse(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All courses</SelectItem>
                      {recordCourses.map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Subject</Label>
                  <Select value={recordSubject} onValueChange={(v)=>setRecordSubject(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All subjects</SelectItem>
                      {recordSubjects.map((s)=><SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Division</Label>
                  <Select value={recordDivision} onValueChange={(v)=>setRecordDivision(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All divisions</SelectItem>
                      {recordDivisions.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Course / Sem</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead className="hidden md:table-cell">Division</TableHead>
                      <TableHead className="hidden md:table-cell">Lecture</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Edit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recordsFiltered.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No attendance records.</TableCell></TableRow>
                    ) : recordsFiltered.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.sessionDate ?? r.date}</TableCell>
                        <TableCell><div>{r.course}</div><div className="text-xs text-muted-foreground">Sem {r.semester}</div></TableCell>
                        <TableCell>{r.subject}</TableCell>
                        <TableCell className="hidden md:table-cell">{r.division ?? "—"}</TableCell>
                        <TableCell className="hidden md:table-cell">{r.lecture ?? "—"}</TableCell>
                        <TableCell><div>{r.studentName}</div><div className="text-xs text-muted-foreground">{r.studentId}</div></TableCell>
                        <TableCell><StatusBadge status={r.status} /></TableCell>
                        <TableCell className="text-right">
                          <Select value={r.status} onValueChange={(v)=>{ if(v) updateRecordStatus(r.id, v as Status) }}>
                            <SelectTrigger className="w-[120px] ml-auto"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectGroup>
                              {STATUS_OPTIONS.map((s)=><SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectGroup></SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="student" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Student Attendance</CardTitle>
              <CardDescription>Subject-wise attendance for a student. Percentage = classes attended / classes conducted * 100.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5"><Label>Student</Label>
                  <Select value={reportStudent?.studentId ?? "__none__"} onValueChange={(v)=>setReportStudentId(!v || v === "__none__" ? "" : v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select student</SelectItem>
                      {students.map((s)=><SelectItem key={s.id} value={s.studentId}>{s.firstName} {s.lastName} ({s.studentId})</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="rounded-lg border p-3">
                  <div className="text-sm text-muted-foreground">Overall Attendance</div>
                  <div className="mt-1 text-2xl font-semibold">{reportOverall.percentage}%</div>
                  <div className="text-xs text-muted-foreground">{reportOverall.attended} attended / {reportOverall.conducted} conducted classes</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Classes Conducted</TableHead>
                      <TableHead>Classes Attended</TableHead>
                      <TableHead>Attendance %</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportStudentRows.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No attendance records for this student.</TableCell></TableRow>
                    ) : reportStudentRows.map((r) => (
                      <TableRow key={r.subject}>
                        <TableCell className="font-medium">{r.subject}</TableCell>
                        <TableCell>{r.conducted}</TableCell>
                        <TableCell>{r.attended}</TableCell>
                        <TableCell>{r.percentage}%</TableCell>
                        <TableCell>
                          {r.percentage < threshold ? <Badge variant="destructive">Below {threshold}%</Badge> : <Badge variant="secondary">OK</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subject" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Subject-wise Reports</CardTitle>
              <CardDescription>Conducted classes are counted from attendance session records (per lecture). Present + Late are counted as attended.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Course</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Sessions</TableHead>
                      <TableHead>Conducted (student-lectures)</TableHead>
                      <TableHead>Present</TableHead>
                      <TableHead>Late</TableHead>
                      <TableHead>Absent</TableHead>
                      <TableHead>Attendance %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjectReport.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No subject attendance data.</TableCell></TableRow>
                    ) : subjectReport.map((r) => (
                      <TableRow key={`${r.course}|${r.subject}`}>
                        <TableCell>{r.course}</TableCell>
                        <TableCell className="font-medium">{r.subject}</TableCell>
                        <TableCell>{r.sessions}</TableCell>
                        <TableCell>{r.conducted}</TableCell>
                        <TableCell>{r.present}</TableCell>
                        <TableCell>{r.late}</TableCell>
                        <TableCell>{r.absent}</TableCell>
                        <TableCell>{r.percentage}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="defaulters" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Defaulter List</CardTitle>
              <CardDescription>Students below attendance threshold. Calculated per subject (classes attended / classes conducted * 100). Overall defaulters also shown.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <Label>Threshold (%)</Label>
                  <Input type="number" min={0} max={100} value={threshold} onChange={(e) => setThreshold(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} className="w-[140px]" />
                </div>
                <p className="text-sm text-muted-foreground pb-2">Default 75%. Showing students below {threshold}%.</p>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-medium">Subject-wise Defaulters</h3>
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Attended / Conducted</TableHead>
                        <TableHead>Attendance %</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subjectDefaulters.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No defaulters below {threshold}%.</TableCell></TableRow>
                      ) : subjectDefaulters.map((d) => (
                        <TableRow key={`${d.studentId}|${d.subject}|${d.course}`}>
                          <TableCell><div className="font-medium">{d.studentName}</div><div className="text-xs text-muted-foreground">{d.studentId}</div></TableCell>
                          <TableCell>{d.course}</TableCell>
                          <TableCell>{d.subject}</TableCell>
                          <TableCell>{d.attended} / {d.conducted}</TableCell>
                          <TableCell className="font-medium">{d.percentage}%</TableCell>
                          <TableCell><Badge variant="destructive">Defaulter</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-medium">Overall Defaulters (all subjects combined)</h3>
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Attended / Conducted</TableHead>
                        <TableHead>Overall %</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {overallDefaulters.length === 0 ? (
                        <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No overall defaulters below {threshold}%.</TableCell></TableRow>
                      ) : overallDefaulters.map((d) => (
                        <TableRow key={`${d.studentId}|${d.course}|overall`}>
                          <TableCell><div className="font-medium">{d.studentName}</div><div className="text-xs text-muted-foreground">{d.studentId}</div></TableCell>
                          <TableCell>{d.course}</TableCell>
                          <TableCell>{d.attended} / {d.conducted}</TableCell>
                          <TableCell className="font-medium">{d.percentage}%</TableCell>
                          <TableCell><Badge variant="destructive">Below {threshold}%</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

