"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Result, ExaminationSubjectSchedule } from "@/lib/mock-data"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ClipboardList, FileCheck2, FileDown, ListChecks, Award, FilePenLine } from "lucide-react"

type GradeInfo = { grade: string; status: "Pass" | "Fail" }

function computeGrade(pct: number, marksObtained: number, passingMarks: number, absent: boolean): GradeInfo {
  if (absent) return { grade: "AB", status: "Fail" }
  if (marksObtained < passingMarks) return { grade: "F", status: "Fail" }
  if (pct >= 90) return { grade: "A+", status: "Pass" }
  if (pct >= 80) return { grade: "A", status: "Pass" }
  if (pct >= 70) return { grade: "B+", status: "Pass" }
  if (pct >= 60) return { grade: "B", status: "Pass" }
  if (pct >= 50) return { grade: "C", status: "Pass" }
  return { grade: "F", status: "Fail" }
}

function pctFrom(marks: number, maxMarks: number) {
  if (maxMarks <= 0) return 0
  return Math.round((marks / maxMarks) * 1000) / 10
}

export default function ResultsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty"]}>
      <Inner />
    </RoleGate>
  )
}

function Inner() {
  const { results, setResults, examinations, examSchedules, setExamSchedules, students, courses, subjects, academicYears, uid } = useData()

  // Marks entry selectors
  const [exId, setExId] = React.useState("")
  const [schedId, setSchedId] = React.useState("")
  const [courseId, setCourseId] = React.useState("")
  const [semester, setSemester] = React.useState("")
  const [division, setDivision] = React.useState("")

  // Draft marks map: studentId -> { marksObtained, absent }
  const [marksDraft, setMarksDraft] = React.useState<Record<string, { marksObtained: string; absent: boolean }>>({})
  const [draftLoadedKey, setDraftLoadedKey] = React.useState("")

  // Result records filters
  const [filterEx, setFilterEx] = React.useState("all")
  const [filterCourse, setFilterCourse] = React.useState("all")
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [filterPublished, setFilterPublished] = React.useState("all")

  const selectedEx = examinations.find((e) => e.id === exId)
  const scheduleOptions = examSchedules.filter((s) => {
    if (exId && s.examinationId !== exId) return false
    if (courseId && s.courseId !== courseId && s.course !== courses.find((c) => c.id === courseId)?.name) return false
    if (semester && String(s.semester) !== String(semester)) return false
    return true
  })
  const selectedSched: ExaminationSubjectSchedule | undefined = examSchedules.find((s) => s.id === schedId)

  const roster = React.useMemo(() => {
    const courseName = courses.find((c) => c.id === courseId)?.name ?? selectedEx?.course ?? selectedSched?.course
    return students
      .filter((s) => {
        if (s.status === "Withdrawn") return false
        if (courseId && s.courseId !== courseId && s.course !== courseName) return false
        if (selectedEx?.courseId && s.courseId !== selectedEx.courseId && s.course !== selectedEx.course) return false
        if (semester && String(s.semester) !== String(semester)) return false
        if (division && (s.division ?? "") !== division) return false
        return true
      })
      .sort((a, b) => (a.rollNumber ?? a.studentId).localeCompare(b.rollNumber ?? b.studentId))
  }, [students, courseId, semester, division, selectedEx, selectedSched, courses])

  const divisionOptions = React.useMemo(() => {
    const set = new Set<string>()
    students.forEach((s) => {
      const cName = courses.find((c) => c.id === courseId)?.name
      if (courseId && s.courseId !== courseId && s.course !== cName) return
      if (semester && String(s.semester) !== String(semester)) return
      if (s.division) set.add(s.division)
    })
    if (set.size === 0) ["A", "B", "C"].forEach((d) => set.add(d))
    return Array.from(set).sort()
  }, [students, courseId, semester, courses])

  const awaitingMarks = examinations.filter((e) => e.status !== "Completed").length + examSchedules.filter((s) => s.marksEntryStatus === "Pending").length
  const marksInProgress = examSchedules.filter((s) => s.marksEntryStatus === "In Progress").length
  const resultsUnderReview = results.filter((r) => r.published === false).length
  const publishedInternally = results.filter((r) => r.published === true).length

  function loadMarksRoster() {
    if (!exId || !schedId) {
      toast.error("Select examination and subject schedule.")
      return
    }
    if (roster.length === 0) {
      toast.error("No students found for selected filters.")
      return
    }
    const key = `${exId}|${schedId}|${division}`
    const draft: Record<string, { marksObtained: string; absent: boolean }> = {}
    for (const s of roster) {
      const existing = results.find(
        (r) =>
          r.examId === exId &&
          (r.examinationSubjectId === schedId || (r.subject === selectedSched?.subject && r.studentId === s.studentId))
      )
      draft[s.studentId] = {
        marksObtained: existing?.absent ? "" : String(existing?.marksObtained ?? ""),
        absent: existing?.absent ?? false,
      }
    }
    setMarksDraft(draft)
    setDraftLoadedKey(key)
    setExamSchedules((p) => p.map((s) => (s.id === schedId && s.marksEntryStatus === "Pending" ? { ...s, marksEntryStatus: "In Progress" } : s)))
    toast.success("Roster loaded. Enter marks and save.")
  }

  function bulkFillAbsent(val: boolean) {
    setMarksDraft((prev) => {
      const next = { ...prev }
      for (const s of roster) {
        next[s.studentId] = { ...next[s.studentId], absent: val, marksObtained: val ? "" : next[s.studentId]?.marksObtained ?? "" }
      }
      return next
    })
  }

  function saveMarks() {
    const key = `${exId}|${schedId}|${division}`
    if (draftLoadedKey !== key || !selectedEx || !selectedSched) {
      toast.error("Load roster before saving.")
      return
    }
    const maxMarks = selectedSched.maxMarks || selectedEx.maxMarks || 0
    const passingMarks = selectedSched.passingMarks || selectedEx.passingMarks || 0
    const ayName = selectedEx.academicYear
    const nowRows: Result[] = roster.map((s) => {
      const d = marksDraft[s.studentId] ?? { marksObtained: "", absent: false }
      const absent = d.absent
      let marksObtained = 0
      if (!absent) {
        const parsed = Number(d.marksObtained)
        if (Number.isNaN(parsed) || parsed < 0) {
          marksObtained = 0
        } else {
          marksObtained = Math.min(parsed, maxMarks)
        }
      }
      const pct = absent ? 0 : pctFrom(marksObtained, maxMarks)
      const g = computeGrade(pct, marksObtained, passingMarks, absent)
      const existing = results.find(
        (r) =>
          r.examId === exId &&
          r.studentId === s.studentId &&
          (r.examinationSubjectId === schedId || (r.subject === selectedSched.subject && !r.examinationSubjectId))
      )
      return {
        id: existing?.id ?? uid("res"),
        examId: exId,
        examName: selectedEx.name,
        examinationSubjectId: schedId,
        studentId: s.studentId,
        studentName: `${s.firstName} ${s.lastName}`.trim(),
        course: selectedSched.course || selectedEx.course,
        subject: selectedSched.subject,
        academicYear: ayName,
        semester: selectedSched.semester ?? selectedEx.semester,
        marksObtained,
        maxMarks,
        internalMarks: existing?.internalMarks ?? 0,
        externalMarks: existing?.externalMarks ?? 0,
        practicalMarks: existing?.practicalMarks ?? 0,
        totalMarks: marksObtained,
        percentage: absent ? 0 : pct,
        grade: g.grade,
        status: g.status,
        published: existing?.published ?? false,
        absent,
        remarks: absent ? "Absent" : undefined,
      }
    })
    setResults((prev) => {
      const kept = prev.filter((r) => {
        const same = r.examId === exId && (r.examinationSubjectId === schedId || (r.subject === selectedSched.subject && roster.some((s) => s.studentId === r.studentId)))
        return !same
      })
      return [...kept, ...nowRows]
    })
    setExamSchedules((p) => p.map((s) => (s.id === schedId ? { ...s, marksEntryStatus: "Submitted" } : s)))
    toast.success("Marks saved.")
  }

  function togglePublish(id: string) {
    setResults((prev) => prev.map((r) => (r.id === id ? { ...r, published: !r.published } : r)))
    toast.success("Publish status updated.")
  }

  const resultsFiltered = results.filter((r) => {
    if (filterEx !== "all" && r.examId !== filterEx) return false
    if (filterCourse !== "all" && r.course !== filterCourse) return false
    if (filterStatus !== "all" && r.status !== filterStatus) return false
    if (filterPublished === "published" && !r.published) return false
    if (filterPublished === "unpublished" && r.published) return false
    return true
  })

  function exportCsv() {
    const rows = [
      ["Exam", "Student ID", "Student Name", "Course", "Subject", "Marks Obtained", "Max Marks", "Percentage", "Grade", "Status", "Published", "Absent"].join(","),
      ...resultsFiltered.map((r) =>
        [
          JSON.stringify(r.examName),
          r.studentId,
          JSON.stringify(r.studentName),
          JSON.stringify(r.course),
          JSON.stringify(r.subject),
          r.absent ? "AB" : String(r.marksObtained),
          String(r.maxMarks),
          r.absent ? "0" : String(r.percentage ?? ""),
          r.grade,
          r.status,
          r.published ? "Yes" : "No",
          r.absent ? "Yes" : "No",
        ].join(",")
      ),
    ].join("\n")
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "result-records.csv"
    a.click()
    URL.revokeObjectURL(url)
    toast.success("CSV exported.")
  }

  const subjectPerf = React.useMemo(() => {
    const map = new Map<string, { subject: string; course: string; count: number; totalPct: number; pass: number; high: number; low: number }>()
    for (const r of results) {
      const key = `${r.course}|${r.subject}`
      const entry = map.get(key) ?? { subject: r.subject, course: r.course, count: 0, totalPct: 0, pass: 0, high: -1, low: 9999 }
      if (!r.absent && typeof r.percentage === "number") {
        entry.count += 1
        entry.totalPct += r.percentage
        if (r.percentage > entry.high) entry.high = r.percentage
        if (r.percentage < entry.low) entry.low = r.percentage
      }
      if (r.status === "Pass") entry.pass += 1
      map.set(key, entry)
    }
    return Array.from(map.values()).map((e) => ({
      subject: e.subject,
      course: e.course,
      avg: e.count > 0 ? Math.round((e.totalPct / e.count) * 10) / 10 : 0,
      high: e.high === -1 ? 0 : e.high,
      low: e.low === 9999 ? 0 : e.low,
      passPct: results.filter((r) => r.course === e.course && r.subject === e.subject).length > 0
        ? Math.round((e.pass / results.filter((r) => r.course === e.course && r.subject === e.subject).length) * 100)
        : 0,
    }))
  }, [results])

  const gradeReports = React.useMemo(() => {
    const map = new Map<string, { studentId: string; studentName: string; course: string; totalPct: number; count: number }>()
    for (const r of results) {
      if (r.absent) continue
      const key = `${r.studentId}|${r.course}`
      const entry = map.get(key) ?? { studentId: r.studentId, studentName: r.studentName, course: r.course, totalPct: 0, count: 0 }
      entry.totalPct += r.percentage ?? 0
      entry.count += 1
      map.set(key, entry)
    }
    return Array.from(map.values()).map((e) => {
      const avg = e.count > 0 ? Math.round((e.totalPct / e.count) * 10) / 10 : 0
      let grade = "F"
      if (avg >= 90) grade = "A+"
      else if (avg >= 80) grade = "A"
      else if (avg >= 70) grade = "B+"
      else if (avg >= 60) grade = "B"
      else if (avg >= 50) grade = "C"
      const sgpaLike = Math.round((avg / 10) * 10) / 10
      return { ...e, avgPct: avg, grade, sgpaLike }
    })
  }, [results])

  return (
    <div className="space-y-6">
      <PageHeader title="Results" description="Marks entry, result records, subject performance, and grade reports (mock data)." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardDescription>Exams Awaiting Marks</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><ClipboardList className="size-5 text-muted-foreground" />{awaitingMarks}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Pending/incomplete schedules</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Marks Entry In Progress</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><ListChecks className="size-5 text-muted-foreground" />{marksInProgress}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Schedules being worked on</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Results Under Review</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><FileCheck2 className="size-5 text-muted-foreground" />{resultsUnderReview}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Unpublished records</CardContent></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Results Published (Internal)</CardDescription><CardTitle className="text-2xl flex items-center gap-2"><Award className="size-5 text-muted-foreground" />{publishedInternally}</CardTitle></CardHeader><CardContent className="text-xs text-muted-foreground">Visible internally (mock)</CardContent></Card>
      </div>

      <Tabs defaultValue="marks">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="marks">Marks Entry</TabsTrigger>
          <TabsTrigger value="records">Result Records</TabsTrigger>
          <TabsTrigger value="performance">Subject Performance</TabsTrigger>
          <TabsTrigger value="grades">Grade Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="marks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Marks Entry Workflow</CardTitle>
              <CardDescription>Select examination, course, semester, division, and subject schedule. Enter marks obtained (max shown). Missing marks are blank; mark Absent explicitly (no auto-fail for empty missing).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1.5"><Label>Examination</Label>
                  <Select value={exId || "__none__"} onValueChange={(v) => { setExId(v === "__none__" ? "" : (v ?? "")); setSchedId(""); setDraftLoadedKey("") }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select exam" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select exam</SelectItem>
                      {examinations.map((e) => <SelectItem key={e.id} value={e.id}>{e.name} ({e.course})</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Course</Label>
                  <Select value={courseId || "__none__"} onValueChange={(v) => { setCourseId(v === "__none__" ? "" : (v ?? "")); setDraftLoadedKey("") }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select course</SelectItem>
                      {courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Semester</Label>
                  <Select value={semester || "__none__"} onValueChange={(v) => { setSemester(v === "__none__" ? "" : (v ?? "")); setDraftLoadedKey("") }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Semester" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select semester</SelectItem>
                      {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => <SelectItem key={n} value={String(n)}>Semester {n}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Division</Label>
                  <Select value={division || "__none__"} onValueChange={(v) => { setDivision(v === "__none__" ? "" : (v ?? "")); setDraftLoadedKey("") }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Division" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select division</SelectItem>
                      {divisionOptions.map((d) => <SelectItem key={d} value={d}>Division {d}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Subject Schedule</Label>
                  <Select value={schedId || "__none__"} onValueChange={(v) => { setSchedId(v === "__none__" ? "" : (v ?? "")); setDraftLoadedKey("") }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select schedule" /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="__none__">Select schedule</SelectItem>
                      {scheduleOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.subject} ({s.examDate})</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={loadMarksRoster}>Load Roster</Button>
                <Button variant="outline" onClick={() => bulkFillAbsent(true)} disabled={!draftLoadedKey}>Bulk Mark Absent</Button>
                <Button variant="outline" onClick={() => bulkFillAbsent(false)} disabled={!draftLoadedKey}>Clear Absent</Button>
                {selectedSched && <div className="ml-auto text-sm text-muted-foreground">Max: {selectedSched.maxMarks} • Passing: {selectedSched.passingMarks}</div>}
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Max Marks</TableHead>
                      <TableHead>Marks Obtained</TableHead>
                      <TableHead>Absent</TableHead>
                      <TableHead>Preview</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roster.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Select filters and load roster.</TableCell></TableRow>
                    ) : roster.map((s) => {
                      const d = marksDraft[s.studentId] ?? { marksObtained: "", absent: false }
                      const maxMarks = selectedSched?.maxMarks ?? 0
                      const passMarks = selectedSched?.passingMarks ?? 0
                      const mo = d.absent ? 0 : Number(d.marksObtained || 0)
                      const pct = d.absent ? 0 : pctFrom(Number.isFinite(mo) ? mo : 0, maxMarks)
                      const g = computeGrade(pct, Number.isFinite(mo) ? mo : 0, passMarks, d.absent)
                      return (
                        <TableRow key={s.id}>
                          <TableCell><div className="font-medium">{s.firstName} {s.lastName}</div><div className="text-xs text-muted-foreground">{s.studentId}</div></TableCell>
                          <TableCell>{maxMarks}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              className="w-[120px]"
                              value={d.marksObtained}
                              disabled={d.absent || !draftLoadedKey}
                              onChange={(e) => setMarksDraft((prev) => ({ ...prev, [s.studentId]: { ...prev[s.studentId], marksObtained: e.target.value } }))}
                              placeholder="—"
                            />
                          </TableCell>
                          <TableCell>
                            <Checkbox
                              checked={d.absent}
                              disabled={!draftLoadedKey}
                              onCheckedChange={(v) => setMarksDraft((prev) => ({ ...prev, [s.studentId]: { marksObtained: "", absent: Boolean(v) } }))}
                            />
                          </TableCell>
                          <TableCell>{draftLoadedKey ? (<span className="text-sm">{d.absent ? "AB" : `${pct}% • ${g.grade} • ${g.status}`}</span>) : "—"}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex gap-2">
                <Button onClick={saveMarks} disabled={!draftLoadedKey}>Save Marks</Button>
                <p className="text-xs text-muted-foreground self-center">Validation: marks cannot exceed max; Absent is explicit. Grade uses configured bands (A+≥90, A≥80, B+≥70, B≥60, C≥50, F). Pass requires marks ≥ passing marks.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="records" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Result Records</CardTitle>
                <CardDescription>Filterable results. Publish/unpublish and export CSV.</CardDescription>
              </div>
              <Button variant="outline" onClick={exportCsv}><FileDown className="size-4 mr-2" />Export CSV</Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1.5"><Label>Examination</Label>
                  <Select value={filterEx} onValueChange={(v) => setFilterEx(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All</SelectItem>
                      {examinations.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Course</Label>
                  <Select value={filterCourse} onValueChange={(v) => setFilterCourse(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All</SelectItem>
                      {courses.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Status</Label>
                  <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="Pass">Pass</SelectItem>
                      <SelectItem value="Fail">Fail</SelectItem>
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Published</Label>
                  <Select value={filterPublished} onValueChange={(v) => setFilterPublished(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="unpublished">Unpublished</SelectItem>
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Exam</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Marks</TableHead>
                      <TableHead>%</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Published</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resultsFiltered.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No results found.</TableCell></TableRow>
                    ) : resultsFiltered.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell><div className="font-medium">{r.studentName}</div><div className="text-xs text-muted-foreground">{r.studentId}</div></TableCell>
                        <TableCell>{r.examName}</TableCell>
                        <TableCell>{r.subject}</TableCell>
                        <TableCell>{r.absent ? "AB" : `${r.marksObtained}/${r.maxMarks}`}</TableCell>
                        <TableCell>{r.absent ? "0%" : `${r.percentage ?? 0}%`}</TableCell>
                        <TableCell>{r.grade}</TableCell>
                        <TableCell><StatusBadge status={r.status} /></TableCell>
                        <TableCell>{r.published ? <Badge variant="secondary">Published</Badge> : <Badge variant="outline">Unpublished</Badge>}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" onClick={() => togglePublish(r.id)}>{r.published ? "Unpublish" : "Publish"}</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Subject Performance</CardTitle>
              <CardDescription>Average, high, low, and pass percentage per subject (from current result records).</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Course</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Avg %</TableHead>
                      <TableHead>High %</TableHead>
                      <TableHead>Low %</TableHead>
                      <TableHead>Pass %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjectPerf.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No performance data.</TableCell></TableRow>
                    ) : subjectPerf.map((s) => (
                      <TableRow key={`${s.course}|${s.subject}`}>
                        <TableCell>{s.course}</TableCell>
                        <TableCell className="font-medium">{s.subject}</TableCell>
                        <TableCell>{s.avg}%</TableCell>
                        <TableCell>{s.high}%</TableCell>
                        <TableCell>{s.low}%</TableCell>
                        <TableCell>{s.passPct}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grades" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Grade Reports (Simple)</CardTitle>
              <CardDescription>Per-student summary across recorded results. Avg % and grade shown (SGPA-style average % / grade, clearly labeled).</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Subjects Counted</TableHead>
                      <TableHead>Avg %</TableHead>
                      <TableHead>SGPA-style (Avg/10)</TableHead>
                      <TableHead>Grade</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gradeReports.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No grade report data.</TableCell></TableRow>
                    ) : gradeReports.map((g) => (
                      <TableRow key={`${g.studentId}|${g.course}`}>
                        <TableCell><div className="font-medium">{g.studentName}</div><div className="text-xs text-muted-foreground">{g.studentId}</div></TableCell>
                        <TableCell>{g.course}</TableCell>
                        <TableCell>{g.count}</TableCell>
                        <TableCell>{g.avgPct}%</TableCell>
                        <TableCell>{g.sgpaLike.toFixed(1)}</TableCell>
                        <TableCell><Badge variant="secondary">{g.grade}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
