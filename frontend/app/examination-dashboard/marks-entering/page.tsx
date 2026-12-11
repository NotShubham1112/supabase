"use client"

import * as React from "react"
import { toast } from "sonner"
import { ArrowUpRight, Award, BookOpen, Calculator, GraduationCap, Save, Settings2, Sparkles, TrendingUp } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { examDepartments, examYears, examStudents, type ExamStudent } from "@/components/examination-dashboard/exam-data"

type Subject = { id: string; name: string; credits: number }
type Mark = { internal: string; external: string }

const defaultSubjectsBySem: Record<number, Subject[]> = {
  1: [
    { id: "s1-m1", name: "Engineering Mathematics I", credits: 4 },
    { id: "s1-phy", name: "Engineering Physics", credits: 3 },
    { id: "s1-bcme", name: "Basic Civil & Mechanical Engg", credits: 3 },
    { id: "s1-pps", name: "Programming for Problem Solving", credits: 4 },
    { id: "s1-workshop", name: "Workshop Practice", credits: 2 },
  ],
  2: [
    { id: "s2-m2", name: "Engineering Mathematics II", credits: 4 },
    { id: "s2-chem", name: "Engineering Chemistry", credits: 3 },
    { id: "s2-egd", name: "Engineering Graphics", credits: 3 },
    { id: "s2-bee", name: "Basic Electrical Engineering", credits: 3 },
    { id: "s2-cs", name: "Communication Skills", credits: 2 },
  ],
  3: [
    { id: "s3-dsa", name: "Data Structures", credits: 4 },
    { id: "s3-dld", name: "Digital Logic Design", credits: 3 },
    { id: "s3-dm", name: "Discrete Mathematics", credits: 4 },
    { id: "s3-oop", name: "Object Oriented Programming", credits: 3 },
    { id: "s3-evs", name: "Environmental Studies", credits: 2 },
  ],
  4: [
    { id: "s4-dbms", name: "Database Management Systems", credits: 4 },
    { id: "s4-os", name: "Operating Systems", credits: 4 },
    { id: "s4-cn", name: "Computer Networks", credits: 3 },
    { id: "s4-toc", name: "Theory of Computation", credits: 3 },
    { id: "s4-mp", name: "Microprocessors", credits: 3 },
  ],
  5: [
    { id: "s5-se", name: "Software Engineering", credits: 3 },
    { id: "s5-wt", name: "Web Technologies", credits: 3 },
    { id: "s5-ml", name: "Machine Learning", credits: 4 },
    { id: "s5-ai", name: "Artificial Intelligence", credits: 4 },
    { id: "s5-cc", name: "Cloud Computing", credits: 3 },
  ],
  6: [
    { id: "s6-cd", name: "Compiler Design", credits: 4 },
    { id: "s6-dwm", name: "Data Warehousing & Mining", credits: 3 },
    { id: "s6-is", name: "Information Security", credits: 3 },
    { id: "s6-daa", name: "Design & Analysis of Algorithms", credits: 4 },
    { id: "s6-project", name: "Mini Project", credits: 2 },
  ],
  7: [
    { id: "s7-bda", name: "Big Data Analytics", credits: 4 },
    { id: "s7-nlp", name: "Natural Language Processing", credits: 3 },
    { id: "s7-iot", name: "Internet of Things", credits: 3 },
    { id: "s7-elective", name: "Department Elective III", credits: 3 },
    { id: "s7-seminar", name: "Seminar", credits: 2 },
  ],
  8: [
    { id: "s8-pm", name: "Project Management", credits: 3 },
    { id: "s8-dl", name: "Deep Learning", credits: 4 },
    { id: "s8-elective", name: "Department Elective IV", credits: 3 },
    { id: "s8-internship", name: "Internship / Industrial Training", credits: 3 },
    { id: "s8-major", name: "Major Project", credits: 6 },
  ],
}

function gradeFor(pct: number) {
  if (pct >= 90) return { grade: "O", points: 10 }
  if (pct >= 80) return { grade: "A+", points: 9 }
  if (pct >= 70) return { grade: "A", points: 8 }
  if (pct >= 60) return { grade: "B+", points: 7 }
  if (pct >= 55) return { grade: "B", points: 6 }
  if (pct >= 50) return { grade: "C", points: 5 }
  if (pct >= 40) return { grade: "P", points: 4 }
  return { grade: "F", points: 0 }
}

export default function MarksEnteringPage() {
  const [dept, setDept] = React.useState(examDepartments[0].slug)
  const [year, setYear] = React.useState("1st-year")
  const [semester, setSemester] = React.useState(1)
  const [subjectsBySem, setSubjectsBySem] = React.useState<Record<number, Subject[]>>(defaultSubjectsBySem)
  const [subjectId, setSubjectId] = React.useState(defaultSubjectsBySem[1][0].id)
  const [roster, setRoster] = React.useState<ExamStudent[]>(() => examStudents.map((s) => ({ ...s })))
  const [marks, setMarks] = React.useState<Record<string, Mark>>({})
  const [internalMax, setInternalMax] = React.useState(30)
  const [externalMax, setExternalMax] = React.useState(70)
  const [passMarks, setPassMarks] = React.useState(40)
  const [minInternal, setMinInternal] = React.useState(0)
  const [minExternal, setMinExternal] = React.useState(0)
  const [useComponentPass, setUseComponentPass] = React.useState(false)

  const selectedYear = examYears.find((y) => y.slug === year)
  const semesters = selectedYear?.semesters ?? []
  const currentSem = semesters.includes(semester) ? semester : (semesters[0] ?? 1)
  const subjects = subjectsBySem[currentSem] ?? []
  const currentSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0]

  React.useEffect(() => {
    if (!semesters.includes(semester) && semesters.length > 0) {
      setSemester(semesters[0])
    }
  }, [year, semesters, semester])

  React.useEffect(() => {
    const list = subjectsBySem[currentSem] ?? []
    if (list.length > 0 && !list.some((s) => s.id === subjectId)) {
      setSubjectId(list[0].id)
    }
  }, [currentSem, subjectsBySem, subjectId])

  const students = roster.filter((s) => s.departmentSlug === dept && s.yearSlug === year && s.semester === currentSem)

  const keyFor = (rollNo: string, subId: string) => `${dept}|${year}|${currentSem}|${subId}|${rollNo}`
  const getMark = (rollNo: string, subId: string) => marks[keyFor(rollNo, subId)] ?? { internal: "", external: "" }

  function setMark(rollNo: string, subId: string, field: "internal" | "external", value: string) {
    if (value !== "" && !/^\d{0,3}$/.test(value)) return
    const k = keyFor(rollNo, subId)
    setMarks((p) => ({ ...p, [k]: { internal: p[k]?.internal ?? "", external: p[k]?.external ?? "", [field]: value } }))
  }

  function clamp(v: string, max: number) {
    if (v === "") return ""
    const n = Number(v)
    if (!Number.isFinite(n)) return ""
    return String(Math.max(0, Math.min(max, n)))
  }

  const totalMax = Math.max(1, internalMax + externalMax)

  function evaluate(m: Mark) {
    const internal = m.internal === "" ? null : Number(m.internal)
    const external = m.external === "" ? null : Number(m.external)
    if (internal === null && external === null) return { total: null as number | null, pct: null as number | null, pass: null as boolean | null, grade: "—", points: 0 }
    const i = internal ?? 0
    const e = external ?? 0
    const total = i + e
    const pct = (total / totalMax) * 100
    const totalPass = total >= passMarks
    const compPass = !useComponentPass || ((internal === null || i >= minInternal) && (external === null || e >= minExternal))
    const pass = totalPass && compPass
    const g = pass ? gradeFor(pct) : { grade: "F", points: 0 }
    return { total, pct, pass, grade: g.grade, points: g.points }
  }

  function creditsObtained(m: Mark, credits: number) {
    const ev = evaluate(m)
    if (ev.pass === null) return null
    return ev.pass ? credits : 0
  }

  function save() {
    const entered = students.filter((s) => {
      const m = getMark(s.rollNo, currentSubject?.id ?? "")
      return m.internal !== "" || m.external !== ""
    }).length
    toast.success(`Marks saved for ${entered} student(s) — ${currentSubject?.name ?? "Subject"} (Sem ${currentSem}).`)
  }

  function promoteAll() {
    if (semesters.length === 0) { toast.error("Passout batch cannot be promoted by semester."); return }
    const idx = semesters.indexOf(currentSem)
    if (idx < 0 || idx === semesters.length - 1) { toast.error("No next semester in this year. Move to next year/semester."); return }
    const nextSem = semesters[idx + 1]
    const ids = new Set(students.map((s) => s.abcId))
    if (ids.size === 0) { toast.error("No students to promote."); return }
    setRoster((prev) => prev.map((s) => (ids.has(s.abcId) && s.departmentSlug === dept && s.yearSlug === year && s.semester === currentSem ? { ...s, semester: nextSem } : s)))
    setSemester(nextSem)
    toast.success(`Promoted ${ids.size} student(s) from Semester ${currentSem} to Semester ${nextSem}.`)
  }

  function updateSubjectCredits(value: string) {
    const credits = Math.max(0, Math.min(20, Number(value) || 0))
    if (!currentSubject) return
    setSubjectsBySem((prev) => ({
      ...prev,
      [currentSem]: (prev[currentSem] ?? []).map((s) => (s.id === currentSubject.id ? { ...s, credits } : s)),
    }))
  }

  const visibleStudents = students
  const stats = React.useMemo(() => {
    let entered = 0
    let passed = 0
    let totalPct = 0
    let creditsEarned = 0
    let creditsPossible = 0
    for (const s of visibleStudents) {
      const m = getMark(s.rollNo, currentSubject?.id ?? "")
      const ev = evaluate(m)
      const credits = currentSubject?.credits ?? 0
      creditsPossible += credits
      if (ev.total !== null) {
        entered++
        totalPct += ev.pct ?? 0
        if (ev.pass) { passed++; creditsEarned += credits }
      }
    }
    return {
      entered,
      passed,
      avg: entered ? Math.round(totalPct / entered) : 0,
      creditsEarned,
      creditsPossible,
    }
  }, [visibleStudents, marks, currentSubject, internalMax, externalMax, passMarks, minInternal, minExternal, useComponentPass, dept, year, currentSem])

  const nextSem = (() => { const idx = semesters.indexOf(currentSem); return idx >= 0 && idx < semesters.length - 1 ? semesters[idx + 1] : null })()

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Marks Entering</h1>
          <p className="text-sm text-muted-foreground">Semester-wise marks entry with editable max marks, passing rules, credits, and promotion.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="outline" onClick={promoteAll} disabled={!nextSem || visibleStudents.length === 0} className="w-full sm:w-auto">
            <ArrowUpRight className="size-4" />Promote to Sem {nextSem ?? "—"}
          </Button>
          <Button onClick={save} className="w-full sm:w-auto"><Save className="size-4" />Save Marks</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2"><BookOpen className="size-4 text-muted-foreground" />Students</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{visibleStudents.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">{stats.entered} mark{stats.entered === 1 ? "" : "s"} entered for selected subject</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2"><TrendingUp className="size-4 text-muted-foreground" />Class Average</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{stats.avg}%</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Based on entered marks (total / max)</CardContent>
        </Card>
        <Card className="sm:col-span-2 xl:col-span-1">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2"><Award className="size-4 text-muted-foreground" />Pass Count</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{stats.passed} / {stats.entered || 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Passing rule: total ≥ {passMarks}{useComponentPass ? `, min I/E ${minInternal}/${minExternal}` : ""}</CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Selection</CardTitle>
            <CardDescription>Choose department, year, semester, and subject.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="marks-dept">Department</Label>
              <Select value={dept} onValueChange={(v) => v && setDept(v)}>
                <SelectTrigger id="marks-dept" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>{examDepartments.map((d) => <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>)}</SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="marks-year">Year</Label>
              <Select value={year} onValueChange={(v) => v && setYear(v)}>
                <SelectTrigger id="marks-year" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>{examYears.filter((y) => y.slug !== "passout").map((y) => <SelectItem key={y.slug} value={y.slug}>{y.label}</SelectItem>)}</SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="marks-sem">Semester</Label>
              <Select value={String(currentSem)} onValueChange={(v) => v && setSemester(Number(v))}>
                <SelectTrigger id="marks-sem" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>{semesters.map((s) => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}</SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="marks-subject">Subject</Label>
              <Select value={currentSubject?.id} onValueChange={(v) => v && setSubjectId(v)}>
                <SelectTrigger id="marks-subject" className="w-full"><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2"><Settings2 className="size-4 text-muted-foreground" />Marks & Credit Settings</CardTitle>
            <CardDescription>Editable exam rules for the selected subject.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="internal-max">Internal Max</Label>
              <Input id="internal-max" type="number" min={0} value={internalMax} onChange={(e) => setInternalMax(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="external-max">External Max</Label>
              <Input id="external-max" type="number" min={0} value={externalMax} onChange={(e) => setExternalMax(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pass-marks">Passing Marks (Total)</Label>
              <Input id="pass-marks" type="number" min={0} value={passMarks} onChange={(e) => setPassMarks(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject-credits">Subject Credits</Label>
              <Input id="subject-credits" type="number" min={0} max={20} value={currentSubject?.credits ?? 0} onChange={(e) => updateSubjectCredits(e.target.value)} />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between gap-4 rounded-lg border bg-muted/20 p-3">
              <div className="space-y-0.5">
                <Label htmlFor="component-pass" className="cursor-pointer">Component-wise pass rule</Label>
                <p className="text-xs text-muted-foreground">Require minimum internal and external marks.</p>
              </div>
              <Switch id="component-pass" checked={useComponentPass} onCheckedChange={setUseComponentPass} />
            </div>
            {useComponentPass && (
              <>
                <div className="space-y-2"><Label htmlFor="min-internal">Min Internal</Label><Input id="min-internal" type="number" min={0} value={minInternal} onChange={(e) => setMinInternal(Math.max(0, Number(e.target.value) || 0))} /></div>
                <div className="space-y-2"><Label htmlFor="min-external">Min External</Label><Input id="min-external" type="number" min={0} value={minExternal} onChange={(e) => setMinExternal(Math.max(0, Number(e.target.value) || 0))} /></div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2"><Calculator className="size-4 text-muted-foreground" />Marks Entry</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-foreground">{currentSubject?.name ?? "Subject"}</span>
              <span className="text-muted-foreground/60">•</span>
              <span>{examDepartments.find((d) => d.slug === dept)?.short} · {selectedYear?.label} · Sem {currentSem}</span>
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="font-normal">Pass {passMarks}/{totalMax}</Badge>
            <Badge variant="outline" className="font-normal">Credits {currentSubject?.credits ?? 0}</Badge>
            <Badge variant="outline" className="font-normal">Max {internalMax}+{externalMax}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[140px]">Roll No</TableHead>
                  <TableHead className="min-w-[180px]">Student</TableHead>
                  <TableHead className="w-[120px]">Internal <span className="text-muted-foreground font-normal">({internalMax})</span></TableHead>
                  <TableHead className="w-[120px]">External <span className="text-muted-foreground font-normal">({externalMax})</span></TableHead>
                  <TableHead className="w-[80px] text-right">Total</TableHead>
                  <TableHead className="w-[72px] text-right">%</TableHead>
                  <TableHead className="w-[80px]">Grade</TableHead>
                  <TableHead className="w-[96px]">Credits</TableHead>
                  <TableHead className="w-[90px]">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-28 text-center">
                      <div className="flex flex-col items-center gap-1 text-muted-foreground">
                        <GraduationCap className="size-5 opacity-50" />
                        <p className="text-sm">No students in this semester.</p>
                        <p className="text-xs">Promote students from the previous semester to continue.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : visibleStudents.map((s) => {
                  const m = getMark(s.rollNo, currentSubject?.id ?? "")
                  const ev = evaluate(m)
                  const credits = currentSubject?.credits ?? 0
                  const earned = creditsObtained(m, credits)
                  const rowTone = ev.pass === true ? "bg-emerald-500/[0.03]" : ev.pass === false ? "bg-destructive/[0.03]" : ""
                  return (
                    <TableRow key={s.rollNo} className={rowTone}>
                      <TableCell className="font-medium tabular-nums">{s.rollNo}</TableCell>
                      <TableCell>
                        <div className="font-medium leading-tight">{s.name}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">{s.prn}</div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={internalMax}
                          value={m.internal}
                          onChange={(e) => setMark(s.rollNo, currentSubject?.id ?? "", "internal", e.target.value)}
                          onBlur={(e) => setMark(s.rollNo, currentSubject?.id ?? "", "internal", clamp(e.target.value, internalMax))}
                          placeholder="—"
                          aria-label={`Internal marks for ${s.name}`}
                          className="h-9 w-full min-w-[84px] tabular-nums"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={externalMax}
                          value={m.external}
                          onChange={(e) => setMark(s.rollNo, currentSubject?.id ?? "", "external", e.target.value)}
                          onBlur={(e) => setMark(s.rollNo, currentSubject?.id ?? "", "external", clamp(e.target.value, externalMax))}
                          placeholder="—"
                          aria-label={`External marks for ${s.name}`}
                          className="h-9 w-full min-w-[84px] tabular-nums"
                        />
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">{ev.total ?? <span className="font-normal text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">{ev.pct === null ? "—" : `${Math.round(ev.pct)}%`}</TableCell>
                      <TableCell>
                        {ev.total === null ? <span className="text-sm text-muted-foreground">—</span> : <Badge variant={ev.pass ? "secondary" : "destructive"} className="min-w-9 justify-center">{ev.grade}</Badge>}
                      </TableCell>
                      <TableCell>
                        {earned === null ? <span className="text-sm text-muted-foreground">—</span> : (
                          <span className={earned > 0 ? "text-sm font-medium tabular-nums text-emerald-600 dark:text-emerald-400" : "text-sm tabular-nums text-muted-foreground"}>
                            {earned} <span className="text-muted-foreground font-normal">/ {credits}</span>
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {ev.pass === null ? <span className="text-sm text-muted-foreground">—</span> : <Badge variant={ev.pass ? "secondary" : "destructive"}>{ev.pass ? "Pass" : "Fail"}</Badge>}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Pass rule:</span> total ≥ {passMarks}/{totalMax}{useComponentPass ? ` and Internal ≥ ${minInternal}, External ≥ ${minExternal}` : ""}. Credits awarded on pass.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={promoteAll} disabled={!nextSem || visibleStudents.length === 0} className="w-full sm:w-auto"><GraduationCap className="size-4" />Promote to Sem {nextSem ?? "—"}</Button>
              <Button onClick={save} className="w-full sm:w-auto"><Save className="size-4" />Save Marks</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
