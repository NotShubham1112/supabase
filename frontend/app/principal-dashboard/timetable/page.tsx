"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { TimetableEntry } from "@/lib/mock-data"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MoreHorizontal, Pencil, XCircle, CalendarClock, AlertTriangle, Users, DoorOpen } from "lucide-react"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
type ViewMode = "weekly" | "class" | "faculty" | "room"
const TIME_SLOTS = ["09:00-10:00", "10:00-11:00", "11:00-12:00", "12:00-13:00", "13:00-14:00", "14:00-15:00", "15:00-16:00", "16:00-17:00"]

type FormState = {
  academicYearId: string
  departmentId: string
  courseId: string
  semester: string
  division: string
  day: string
  startTime: string
  endTime: string
  subjectId: string
  facultyId: string
  room: string
  roomType: "Classroom" | "Laboratory" | "Seminar Hall"
  status: "Active" | "Cancelled"
}

const emptyForm: FormState = {
  academicYearId: "",
  departmentId: "",
  courseId: "",
  semester: "1",
  division: "A",
  day: "Monday",
  startTime: "09:00",
  endTime: "10:00",
  subjectId: "",
  facultyId: "",
  room: "",
  roomType: "Classroom",
  status: "Active",
}

function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number)
  return (h || 0) * 60 + (m || 0)
}
function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  const as = toMinutes(aStart), ae = toMinutes(aEnd), bs = toMinutes(bStart), be = toMinutes(bEnd)
  return as < be && bs < ae
}
function timeLabel(start: string, end: string) { return `${start} - ${end}` }
function norm(s: string) { return s.trim().toLowerCase() }

export default function TimetablePage() {
  return <RoleGate allow={["Principal", "Administrator", "Faculty"]}><Inner /></RoleGate>
}

function Inner() {
  const { timetable, setTimetable, departments, courses, subjects, faculty, academicYears, uid } = useData()
  const [view, setView] = React.useState<ViewMode>("weekly")
  const [ayFilter, setAyFilter] = React.useState("all")
  const [deptFilter, setDeptFilter] = React.useState("all")
  const [courseFilter, setCourseFilter] = React.useState("all")
  const [semFilter, setSemFilter] = React.useState("all")
  const [divFilter, setDivFilter] = React.useState("all")
  const [facultyFilter, setFacultyFilter] = React.useState("all")
  const [roomFilter, setRoomFilter] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<TimetableEntry | null>(null)
  const [cancelId, setCancelId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<FormState>(emptyForm)

  const currentAY = academicYears.find((a) => a.isCurrent) ?? academicYears[0]

  const courseOptions = courses.filter((c) => deptFilter === "all" || c.departmentId === deptFilter || c.department === departments.find((d) => d.id === deptFilter)?.name)
  const filterCourseOptions = courses.filter((c) => deptFilter === "all" || c.departmentId === deptFilter)
  const formCourseOptions = courses.filter((c) => !form.departmentId || c.departmentId === form.departmentId)
  const formSubjectOptions = subjects.filter((s) => (!form.courseId || s.courseId === form.courseId || s.course === courses.find((c) => c.id === form.courseId)?.name) && (!form.semester || String(s.semester) === form.semester))
  const formFacultyOptions = faculty.filter((f) => !form.departmentId || f.department === departments.find((d) => d.id === form.departmentId)?.name || !departments.find((d)=>d.id===form.departmentId))
  const roomOptions = Array.from(new Set(timetable.map((t) => t.room).filter(Boolean))).sort()

  const filtered = timetable.filter((t) => {
    if (ayFilter !== "all" && (t.academicYearId ?? "") !== ayFilter && (t.academicYear ?? "") !== (academicYears.find(a=>a.id===ayFilter)?.name ?? "")) return false
    if (deptFilter !== "all" && (t.departmentId ?? "") !== deptFilter && t.department !== (departments.find(d=>d.id===deptFilter)?.name ?? "")) return false
    if (courseFilter !== "all" && (t.courseId ?? "") !== courseFilter && t.course !== (courses.find(c=>c.id===courseFilter)?.name ?? "")) return false
    if (semFilter !== "all" && String(t.semester) !== semFilter) return false
    if (divFilter !== "all" && (t.division || t.section || "A") !== divFilter) return false
    if (view === "faculty" && facultyFilter !== "all" && (t.facultyId ?? "") !== facultyFilter && t.faculty !== (faculty.find(f=>f.id===facultyFilter)?.name ?? "")) return false
    if (view === "room" && roomFilter !== "all" && t.room !== roomFilter) return false
    return true
  }).sort((a, b) => {
    const da = DAYS.indexOf(a.day as typeof DAYS[number]); const db = DAYS.indexOf(b.day as typeof DAYS[number])
    if (da !== db) return da - db
    return toMinutes(a.startTime) - toMinutes(b.startTime)
  })

  function setF<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((p) => ({ ...p, [k]: v })) }

  function openAdd() {
    const ay = ayFilter !== "all" ? academicYears.find(a=>a.id===ayFilter) : currentAY
    const dept = deptFilter !== "all" ? departments.find(d=>d.id===deptFilter) : undefined
    const course = courseFilter !== "all" ? courses.find(c=>c.id===courseFilter) : undefined
    setEditing(null)
    setForm({
      ...emptyForm,
      academicYearId: ay?.id ?? currentAY?.id ?? "",
      departmentId: dept?.id ?? course?.departmentId ?? "",
      courseId: course?.id ?? "",
      semester: semFilter !== "all" ? semFilter : "1",
      division: divFilter !== "all" ? divFilter : "A",
    })
    setOpen(true)
  }

  function openEdit(t: TimetableEntry) {
    setEditing(t)
    const course = courses.find((c) => c.id === t.courseId) ?? courses.find((c) => c.name === t.course)
    const dept = departments.find((d) => d.id === t.departmentId) ?? departments.find((d) => d.name === t.department) ?? departments.find((d) => d.id === course?.departmentId)
    const subject = subjects.find((s) => s.id === t.subjectId) ?? subjects.find((s) => s.name === t.subject && s.courseId === course?.id)
    const fac = faculty.find((f) => f.id === t.facultyId) ?? faculty.find((f) => f.name === t.faculty)
    const ay = academicYears.find((a) => a.id === t.academicYearId) ?? academicYears.find((a) => a.name === t.academicYear)
    setForm({
      academicYearId: ay?.id ?? "",
      departmentId: dept?.id ?? course?.departmentId ?? "",
      courseId: course?.id ?? "",
      semester: String(t.semester),
      division: t.division || t.section || "A",
      day: t.day,
      startTime: t.startTime,
      endTime: t.endTime,
      subjectId: subject?.id ?? "",
      facultyId: fac?.id ?? "",
      room: t.room,
      roomType: t.roomType ?? "Classroom",
      status: t.status ?? "Active",
    })
    setOpen(true)
  }

  function validate(candidate: Omit<TimetableEntry, "id">, editingId?: string) {
    if (!candidate.courseId || !candidate.course) return "Course is required."
    if (!candidate.subjectId || !candidate.subject) return "Subject is required."
    if (!candidate.facultyId || !candidate.faculty) return "Faculty is required."
    if (!candidate.room.trim()) return "Classroom/lab is required."
    if (!candidate.day) return "Day is required."
    if (!candidate.startTime || !candidate.endTime) return "Start and end time are required."
    if (toMinutes(candidate.startTime) >= toMinutes(candidate.endTime)) return "End time must be after start time."
    if (!candidate.division.trim()) return "Division is required."
    if (candidate.semester < 1) return "Semester is invalid."

    const subject = subjects.find((s) => s.id === candidate.subjectId)
    const course = courses.find((c) => c.id === candidate.courseId)
    if (subject && course) {
      const sameCourse = subject.courseId === course.id || subject.course === course.name
      if (!sameCourse) return "Selected subject does not belong to the selected course."
      if (Number(subject.semester) !== Number(candidate.semester)) return "Selected subject does not belong to the selected semester."
    }

    const others = timetable.filter((t) => t.id !== editingId && (t.status ?? "Active") !== "Cancelled" && candidate.status !== "Cancelled")
    for (const t of others) {
      if (t.day !== candidate.day) continue
      if (!overlaps(candidate.startTime, candidate.endTime, t.startTime, t.endTime)) continue
      if ((candidate.facultyId && t.facultyId === candidate.facultyId) || norm(t.faculty) === norm(candidate.faculty)) {
        return `Faculty double booking: ${candidate.faculty} already has ${t.subject} (${t.startTime}-${t.endTime}).`
      }
      if (norm(t.room) === norm(candidate.room)) {
        return `Classroom double booking: ${candidate.room} is already used by ${t.course} (${t.startTime}-${t.endTime}).`
      }
      const sameClass = (candidate.courseId ? t.courseId === candidate.courseId : norm(t.course) === norm(candidate.course))
        && Number(t.semester) === Number(candidate.semester)
        && norm(t.division || t.section || "A") === norm(candidate.division)
      if (sameClass) {
        return `Division timetable overlap: ${candidate.course} Sem ${candidate.semester} Div ${candidate.division} already has ${t.subject} (${t.startTime}-${t.endTime}).`
      }
    }
    return null
  }

  function save() {
    const course = courses.find((c) => c.id === form.courseId)
    const dept = departments.find((d) => d.id === form.departmentId) ?? departments.find((d) => d.id === course?.departmentId)
    const subject = subjects.find((s) => s.id === form.subjectId)
    const fac = faculty.find((f) => f.id === form.facultyId)
    const ay = academicYears.find((a) => a.id === form.academicYearId)

    const payload: Omit<TimetableEntry, "id"> = {
      academicYearId: ay?.id,
      academicYear: ay?.name,
      departmentId: dept?.id ?? course?.departmentId,
      department: dept?.name ?? course?.department ?? "",
      courseId: course?.id ?? "",
      course: course?.name ?? "",
      semester: Number(form.semester) || 1,
      division: form.division.trim() || "A",
      section: form.division.trim() || "A",
      day: form.day,
      startTime: form.startTime,
      endTime: form.endTime,
      subjectId: subject?.id,
      subject: subject?.name ?? "",
      facultyId: fac?.id,
      faculty: fac?.name ?? "",
      room: form.room.trim(),
      roomType: form.roomType,
      status: form.status,
    }

    const err = validate(payload, editing?.id)
    if (err) { toast.error(err); return }

    if (editing) {
      setTimetable((prev) => prev.map((t) => t.id === editing.id ? { ...editing, ...payload } : t))
      toast.success("Timetable entry updated.")
    } else {
      setTimetable((prev) => [{ id: uid("tt"), ...payload }, ...prev])
      toast.success("Timetable entry added.")
    }
    setOpen(false)
  }

  function cancelEntry() {
    if (!cancelId) return
    setTimetable((prev) => prev.map((t) => t.id === cancelId ? { ...t, status: "Cancelled" } : t))
    toast.success("Timetable entry cancelled.")
    setCancelId(null)
  }

  const active = filtered.filter((t) => (t.status ?? "Active") === "Active")
  const conflictCount = React.useMemo(() => {
    let count = 0
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i], b = active[j]
        if (a.day !== b.day || !overlaps(a.startTime, a.endTime, b.startTime, b.endTime)) continue
        const facultyConflict = (a.facultyId && b.facultyId && a.facultyId === b.facultyId) || norm(a.faculty) === norm(b.faculty)
        const roomConflict = norm(a.room) === norm(b.room)
        const classConflict = ((a.courseId && b.courseId && a.courseId === b.courseId) || norm(a.course) === norm(b.course)) && Number(a.semester) === Number(b.semester) && norm(a.division || a.section || "A") === norm(b.division || b.section || "A")
        if (facultyConflict || roomConflict || classConflict) count++
      }
    }
    return count
  }, [active])

  const stats = {
    total: filtered.length,
    conflicts: conflictCount,
    faculty: new Set(active.map((t) => t.facultyId || t.faculty).filter(Boolean)).size,
    rooms: new Set(active.map((t) => norm(t.room)).filter(Boolean)).size,
  }

  const cancelTarget = timetable.find((t) => t.id === cancelId) ?? null

  // Clean 1-hour row structure (09:00-17:00). Multi-hour slots render in their start row with rowSpan.
  const HOUR_SLOTS: [string, string][] = [
    ["09:00", "10:00"], ["10:00", "11:00"], ["11:00", "12:00"], ["12:00", "13:00"],
    ["13:00", "14:00"], ["14:00", "15:00"], ["15:00", "16:00"], ["16:00", "17:00"],
  ]

  function slotIndex(time: string) { return HOUR_SLOTS.findIndex(([s]) => s === time) }
  function slotSpan(start: string, end: string) {
    const si = slotIndex(start)
    const ei = HOUR_SLOTS.findIndex(([, e]) => e === end)
    if (si >= 0 && ei >= si) return ei - si + 1
    // fallback: compute from duration in 60-min blocks
    const mins = Math.max(60, toMinutes(end) - toMinutes(start))
    return Math.max(1, Math.round(mins / 60))
  }

  function entriesStartingAt(day: string, slotStart: string) {
    return filtered.filter((t) => t.day === day && t.startTime === slotStart)
  }

  // For a given day+slot row, is this cell covered by a multi-hour entry that started earlier?
  function coveredByRowSpan(day: string, rowIndex: number) {
    const [slotStart] = HOUR_SLOTS[rowIndex]
    return filtered.some((t) => {
      if (t.day !== day) return false
      const si = slotIndex(t.startTime)
      if (si < 0 || si >= rowIndex) return false
      return si + slotSpan(t.startTime, t.endTime) > rowIndex
    })
  }

  function conflictFor(t: TimetableEntry) {
    return active.some((o) => o.id !== t.id && o.day === t.day && overlaps(o.startTime, o.endTime, t.startTime, t.endTime) && (
      ((o.facultyId && t.facultyId && o.facultyId === t.facultyId) || norm(o.faculty) === norm(t.faculty)) ||
      norm(o.room) === norm(t.room) ||
      (((o.courseId && t.courseId && o.courseId === t.courseId) || norm(o.course) === norm(t.course)) && Number(o.semester) === Number(t.semester) && norm(o.division || o.section || "A") === norm(t.division || t.section || "A"))
    ))
  }

  const groupedByClass = Array.from(new Map(filtered.map((t) => {
    const key = `${t.course}||${t.semester}||${t.division || t.section || "A"}`
    return [key, { course: t.course, semester: t.semester, division: t.division || t.section || "A", entries: filtered.filter(x => x.course === t.course && x.semester === t.semester && (x.division||x.section||"A") === (t.division||t.section||"A")) }]
  })).values())

  const groupedByFaculty = Array.from(new Map(filtered.map((t) => [t.facultyId || t.faculty, { faculty: t.faculty, entries: filtered.filter(x => (x.facultyId||x.faculty) === (t.facultyId||t.faculty)) }])).values()).filter(g=>g.faculty)
  const groupedByRoom = Array.from(new Map(filtered.map((t) => [norm(t.room), { room: t.room, entries: filtered.filter(x => norm(x.room) === norm(t.room)) }])).values()).filter(g=>g.room)
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Timetable" description="Manage class schedules across departments, courses, and faculty." actionLabel="Add Entry" onAction={openAdd}>
        <Select value={view} onValueChange={(v) => { if (v) setView(v as ViewMode) }}>
          <SelectTrigger className="w-full sm:w-[220px]"><SelectValue placeholder="View" /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="weekly">Weekly Timetable</SelectItem>
            <SelectItem value="class">Class-Division Timetable</SelectItem>
            <SelectItem value="faculty">Faculty Timetable</SelectItem>
            <SelectItem value="room">Classroom Timetable</SelectItem>
          </SelectGroup></SelectContent>
        </Select>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarClock} label="Total Slots" value={stats.total} />
        <StatCard icon={AlertTriangle} label="Conflicts Detected" value={stats.conflicts} tone={stats.conflicts > 0 ? "destructive" : "ok"} />
        <StatCard icon={Users} label="Faculty Assigned" value={stats.faculty} />
        <StatCard icon={DoorOpen} label="Rooms Used" value={stats.rooms} />
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
            <Select value={ayFilter} onValueChange={(v) => { if (v) setAyFilter(v) }}>
              <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Academic year" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Academic Years</SelectItem>
                {academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.isCurrent ? " (current)" : ""}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={deptFilter} onValueChange={(v) => { if (v) { setDeptFilter(v); setCourseFilter("all") } }}>
              <SelectTrigger className="w-full md:w-[200px]"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={courseFilter} onValueChange={(v) => { if (v) setCourseFilter(v) }}>
              <SelectTrigger className="w-full md:w-[240px]"><SelectValue placeholder="Course" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Courses</SelectItem>
                {filterCourseOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={semFilter} onValueChange={(v) => { if (v) setSemFilter(v) }}>
              <SelectTrigger className="w-full md:w-[140px]"><SelectValue placeholder="Semester" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Semesters</SelectItem>
                {[1,2,3,4,5,6,7,8].map((n) => <SelectItem key={n} value={String(n)}>Sem {n}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={divFilter} onValueChange={(v) => { if (v) setDivFilter(v) }}>
              <SelectTrigger className="w-full md:w-[130px]"><SelectValue placeholder="Division" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Divisions</SelectItem>
                {["A","B","C","D"].map((d) => <SelectItem key={d} value={d}>Div {d}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            {view === "faculty" && (
              <Select value={facultyFilter} onValueChange={(v) => { if (v) setFacultyFilter(v) }}>
                <SelectTrigger className="w-full md:w-[220px]"><SelectValue placeholder="Faculty" /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="all">All Faculty</SelectItem>
                  {faculty.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            )}
            {view === "room" && (
              <Select value={roomFilter} onValueChange={(v) => { if (v) setRoomFilter(v) }}>
                <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Room" /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="all">All Rooms</SelectItem>
                  {roomOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            )}
            <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} slot(s)</div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={view === "weekly" ? "grid" : "list"} onValueChange={(v) => { if (v === "grid") setView("weekly"); else if (view === "weekly") setView("class") }}>
        <TabsList>
          <TabsTrigger value="grid">Weekly Grid</TabsTrigger>
          <TabsTrigger value="list">List / Management</TabsTrigger>
        </TabsList>

        <TabsContent value="grid" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Weekly Timetable (Mon–Sat)</CardTitle>
              <p className="text-sm text-muted-foreground">Filtered slots shown by day and time. Multi-hour labs span their full duration. Use filters above to narrow by class, faculty, or room.</p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border">
                <Table className="min-w-[980px] table-fixed">
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead className="w-[110px]">Time</TableHead>
                      {DAYS.map((d) => <TableHead key={d} className="w-[150px]">{d}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {HOUR_SLOTS.map(([s, e], rowIndex) => (
                      <TableRow key={`${s}-${e}`}>
                        <TableCell className="align-top font-medium whitespace-nowrap">{timeLabel(s, e)}</TableCell>
                        {DAYS.map((day) => {
                          if (coveredByRowSpan(day, rowIndex)) return null
                          const items = entriesStartingAt(day, s)
                          // Pick up entries whose start falls within this hour window but not aligned to the grid (defensive).
                          const cellItems = items.length > 0 ? items : filtered.filter((t) => t.day === day && toMinutes(t.startTime) >= toMinutes(s) && toMinutes(t.startTime) < toMinutes(e) && slotIndex(t.startTime) < 0)
                          const maxSpan = cellItems.reduce((m, t) => Math.max(m, slotSpan(t.startTime, t.endTime)), 1)
                          const rowSpan = cellItems.length > 0 ? maxSpan : 1
                          return (
                            <TableCell key={day} rowSpan={rowSpan} className="whitespace-normal align-top p-2">
                              {cellItems.length === 0 ? <span className="text-muted-foreground/40">—</span> : (
                                <div className="flex flex-col gap-2">
                                  {cellItems.map((t) => {
                                    const conflict = conflictFor(t)
                                    const durationHours = Math.max(1, Math.round((toMinutes(t.endTime) - toMinutes(t.startTime)) / 60))
                                    return (
                                      <button key={t.id} type="button" onClick={() => openEdit(t)} className={`w-full min-w-0 rounded-md border p-2 text-left text-xs transition-colors hover:bg-muted ${conflict ? "border-destructive/60 bg-destructive/5" : "bg-background"} ${(t.status ?? "Active") === "Cancelled" ? "opacity-60" : ""}`}>
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                          <span className="min-w-min break-words font-medium leading-snug">{t.subject}</span>
                                          <div className="flex shrink-0 items-center gap-1">
                                            {durationHours > 1 && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{durationHours} hrs</span>}
                                            {(t.status ?? "Active") === "Cancelled" && <StatusBadge status="Cancelled" />}
                                          </div>
                                        </div>
                                        <div className="mt-1 break-words text-muted-foreground">{t.faculty}</div>
                                        <div className="mt-0.5 break-words text-muted-foreground">
                                          <span>{t.room}</span>
                                          <span className="text-muted-foreground/70"> • </span>
                                          <span>S{t.semester}-{t.division || t.section || "A"}</span>
                                        </div>
                                        <div className="mt-1 text-[10px] text-muted-foreground">{t.startTime}-{t.endTime}{t.roomType === "Laboratory" ? " • Lab" : ""}</div>
                                        {conflict && <div className="mt-1 font-medium text-destructive">Conflict</div>}
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          {view === "class" && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Class-Division Timetable</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {groupedByClass.length === 0 ? <p className="text-sm text-muted-foreground">No timetable entries for selected filters.</p> : groupedByClass.map((g) => (
                  <div key={`${g.course}-${g.semester}-${g.division}`} className="space-y-2">
                    <div className="font-medium">{g.course} — Semester {g.semester} / Div {g.division}</div>
                    <MiniEntriesTable entries={g.entries} onEdit={openEdit} onCancel={setCancelId} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {view === "faculty" && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Faculty Timetable</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {groupedByFaculty.length === 0 ? <p className="text-sm text-muted-foreground">No timetable entries for selected filters.</p> : groupedByFaculty.map((g) => (
                  <div key={g.faculty} className="space-y-2">
                    <div className="font-medium">{g.faculty}</div>
                    <MiniEntriesTable entries={g.entries} onEdit={openEdit} onCancel={setCancelId} showFaculty={false} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {view === "room" && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Classroom / Lab Timetable</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {groupedByRoom.length === 0 ? <p className="text-sm text-muted-foreground">No timetable entries for selected filters.</p> : groupedByRoom.map((g) => (
                  <div key={g.room} className="space-y-2">
                    <div className="font-medium">{g.room}</div>
                    <MiniEntriesTable entries={g.entries} onEdit={openEdit} onCancel={setCancelId} showRoom={false} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">All Timetable Entries</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Day / Time</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead className="hidden md:table-cell">Faculty</TableHead>
                      <TableHead className="hidden md:table-cell">Room</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-12 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No timetable entries found.</TableCell></TableRow> : filtered.map((t) => (
                      <TableRow key={t.id} className={(t.status ?? "Active") === "Cancelled" ? "opacity-60" : ""}>
                        <TableCell><div className="font-medium">{t.day}</div><div className="text-xs text-muted-foreground">{t.startTime} - {t.endTime}</div></TableCell>
                        <TableCell><div>{t.course}</div><div className="text-xs text-muted-foreground">Sem {t.semester} • Div {t.division || t.section || "A"}</div></TableCell>
                        <TableCell>{t.subject}</TableCell>
                        <TableCell className="hidden md:table-cell">{t.faculty}</TableCell>
                        <TableCell className="hidden md:table-cell">{t.room}{t.roomType ? <span className="text-muted-foreground"> ({t.roomType})</span> : null}</TableCell>
                        <TableCell><StatusBadge status={t.status ?? "Active"} /></TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(t)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onClick={() => setCancelId(t.id)} disabled={(t.status ?? "Active") === "Cancelled"}><XCircle className="size-4" />Cancel entry</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Timetable Entry" : "Add Timetable Entry"}</DialogTitle>
            <DialogDescription>Define class slot, subject, faculty, and room. Conflicts are validated before saving.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Academic Year</Label>
              <Select value={form.academicYearId || undefined} onValueChange={(v) => { if (v) setF("academicYearId", v) }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select academic year" /></SelectTrigger>
                <SelectContent><SelectGroup>{academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.isCurrent ? " (current)" : ""}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Department</Label>
              <Select value={form.departmentId || undefined} onValueChange={(v) => { if (v) { setF("departmentId", v); setF("courseId", ""); setF("subjectId", ""); setF("facultyId", "") } }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent><SelectGroup>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Course *</Label>
              <Select value={form.courseId || undefined} onValueChange={(v) => { if (v) { const c = courses.find(x=>x.id===v); setForm((p)=>({...p, courseId:v, departmentId:c?.departmentId ?? p.departmentId, subjectId:"" })) } }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                <SelectContent><SelectGroup>{formCourseOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Semester *</Label>
              <Select value={form.semester} onValueChange={(v) => { if (v) { setF("semester", v); setF("subjectId", "") } }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{[1,2,3,4,5,6,7,8].map((n) => <SelectItem key={n} value={String(n)}>Semester {n}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Division *</Label>
              <Select value={form.division} onValueChange={(v) => { if (v) setF("division", v) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{["A","B","C","D"].map((d) => <SelectItem key={d} value={d}>Division {d}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Day *</Label>
              <Select value={form.day} onValueChange={(v) => { if (v) setF("day", v) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{DAYS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Start Time *</Label><Input type="time" value={form.startTime} onChange={(e) => setF("startTime", e.target.value)} /></div>
            <div className="space-y-2"><Label>End Time *</Label><Input type="time" value={form.endTime} onChange={(e) => setF("endTime", e.target.value)} /></div>
            <div className="space-y-2"><Label>Subject *</Label>
              <Select value={form.subjectId || undefined} onValueChange={(v) => { if (v) {
                const s = subjects.find(x=>x.id===v)
                setForm((p)=>({
                  ...p,
                  subjectId: v,
                  facultyId: p.facultyId || s?.facultyId || "",
                  courseId: p.courseId || s?.courseId || "",
                  semester: p.semester || (s ? String(s.semester) : p.semester),
                }))
              } }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent><SelectGroup>{formSubjectOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
              {form.courseId && formSubjectOptions.length === 0 && <p className="text-xs text-muted-foreground">No subjects found for selected course/semester.</p>}
            </div>
            <div className="space-y-2"><Label>Faculty *</Label>
              <Select value={form.facultyId || undefined} onValueChange={(v) => { if (v) setF("facultyId", v) }}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select faculty" /></SelectTrigger>
                <SelectContent><SelectGroup>{(formFacultyOptions.length ? formFacultyOptions : faculty).map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Classroom / Lab *</Label><Input value={form.room} onChange={(e) => setF("room", e.target.value)} placeholder="e.g. C-201 / Lab-3" /></div>
            <div className="space-y-2"><Label>Room Type</Label>
              <Select value={form.roomType} onValueChange={(v) => { if (v) setF("roomType", v as FormState["roomType"]) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="Classroom">Classroom</SelectItem>
                  <SelectItem value="Laboratory">Laboratory</SelectItem>
                  <SelectItem value="Seminar Hall">Seminar Hall</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => { if (v) setF("status", v as "Active" | "Cancelled") }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save changes" : "Add entry"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(o) => { if (!o) setCancelId(null) }}
        title="Cancel timetable entry?"
        description={cancelTarget ? `This will mark ${cancelTarget.subject} (${cancelTarget.day} ${cancelTarget.startTime}-${cancelTarget.endTime}) as cancelled.` : "This will mark the selected timetable entry as cancelled."}
        confirmLabel="Cancel entry"
        onConfirm={cancelEntry}
      />
    </div>
  )
}

function StatCard({ icon: Icon, label, value, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; tone?: "destructive" | "ok" }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`rounded-md border p-2 ${tone === "destructive" ? "text-destructive" : "text-muted-foreground"}`}><Icon className="size-4" /></div>
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className={`text-xl font-semibold ${tone === "destructive" ? "text-destructive" : ""}`}>{value}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function MiniEntriesTable({ entries, onEdit, onCancel, showFaculty = true, showRoom = true }: { entries: TimetableEntry[]; onEdit: (t: TimetableEntry) => void; onCancel: (id: string) => void; showFaculty?: boolean; showRoom?: boolean }) {
  const sorted = [...entries].sort((a, b) => {
    const da = DAYS.indexOf(a.day as typeof DAYS[number]); const db = DAYS.indexOf(b.day as typeof DAYS[number])
    if (da !== db) return da - db
    return toMinutes(a.startTime) - toMinutes(b.startTime)
  })
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="bg-muted"><TableRow>
          <TableHead>Day</TableHead><TableHead>Time</TableHead><TableHead>Subject</TableHead>
          {showFaculty && <TableHead className="hidden md:table-cell">Faculty</TableHead>}
          {showRoom && <TableHead className="hidden md:table-cell">Room</TableHead>}
          <TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {sorted.map((t) => (
            <TableRow key={t.id} className={(t.status ?? "Active") === "Cancelled" ? "opacity-60" : ""}>
              <TableCell>{t.day}</TableCell>
              <TableCell>{t.startTime}-{t.endTime}</TableCell>
              <TableCell>{t.subject}</TableCell>
              {showFaculty && <TableCell className="hidden md:table-cell">{t.faculty}</TableCell>}
              {showRoom && <TableCell className="hidden md:table-cell">{t.room}</TableCell>}
              <TableCell><StatusBadge status={t.status ?? "Active"} /></TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit(t)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" disabled={(t.status ?? "Active") === "Cancelled"} onClick={() => onCancel(t.id)}><XCircle className="size-4" />Cancel</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
