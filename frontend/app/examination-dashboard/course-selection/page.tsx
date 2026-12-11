"use client"

import * as React from "react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { examDepartments, examYears } from "@/components/examination-dashboard/exam-data"

const coursesByDept: Record<string, string[]> = {
  "computer-science-engineering": ["Data Structures", "Operating Systems", "Database Management", "Computer Networks", "Software Engineering", "Machine Learning"],
  "electronics-communication": ["Digital Electronics", "Signals & Systems", "Communication Systems", "VLSI Design", "Embedded Systems", "Control Systems"],
  "mechanical-engineering": ["Thermodynamics", "Fluid Mechanics", "Machine Design", "Manufacturing Processes", "Heat Transfer", "CAD/CAM"],
  "civil-engineering": ["Structural Analysis", "Geotechnical Engineering", "Surveying", "Concrete Technology", "Transportation Engineering", "Environmental Engineering"],
  "electrical-engineering": ["Circuit Theory", "Power Systems", "Electrical Machines", "Power Electronics", "Control Engineering", "Renewable Energy"],
}

export default function CourseSelectionPage() {
  const [dept, setDept] = React.useState(examDepartments[0].slug)
  const [year, setYear] = React.useState(examYears[0].slug)
  const [selected, setSelected] = React.useState<Record<string, boolean>>({})

  const courses = coursesByDept[dept] ?? []
  const count = courses.filter((c) => selected[`${dept}:${c}`]).length

  function toggle(course: string) {
    const key = `${dept}:${course}`
    setSelected((p) => ({ ...p, [key]: !p[key] }))
  }

  function save() {
    toast.success(`Course selection saved for ${examDepartments.find((d) => d.slug === dept)?.short} - ${examYears.find((y) => y.slug === year)?.label}. (${count} selected)`)
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Course Selection</h1>
        <p className="text-sm text-muted-foreground">Select courses for a department and year for the examination session.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Selection Criteria</CardTitle>
          <CardDescription>Choose department and year, then pick applicable courses.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={dept} onValueChange={(v) => v && setDept(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {examDepartments.map((d) => <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Year</Label>
              <Select value={year} onValueChange={(v) => v && setYear(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {examYears.map((y) => <SelectItem key={y.slug} value={y.slug}>{y.label}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Courses</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              {courses.map((course) => {
                const key = `${dept}:${course}`
                const checked = !!selected[key]
                return (
                  <label key={key} className="flex cursor-pointer items-center gap-3 rounded-md border p-3 hover:bg-muted/40">
                    <Checkbox checked={checked} onCheckedChange={() => toggle(course)} />
                    <span className="text-sm">{course}</span>
                  </label>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">{count} course(s) selected</p>
            <Button onClick={save}>Save Selection</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
