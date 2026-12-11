"use client"

import * as React from "react"
import { Suspense } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { BookOpen, ChevronRight, GraduationCap, RefreshCw } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useExamQuery } from "../../_lib/query"
import { getDepartmentBySlug, listStudents } from "../../_lib/db/students"

const YEARS = [
  { slug: "1st-year", label: "1st Year", year: 1 as const, batchOffset: 0, semesters: [1, 2] },
  { slug: "2nd-year", label: "2nd Year", year: 2 as const, batchOffset: -1, semesters: [3, 4] },
  { slug: "3rd-year", label: "3rd Year", year: 3 as const, batchOffset: -2, semesters: [5, 6] },
  { slug: "4th-year", label: "4th Year", year: 4 as const, batchOffset: -3, semesters: [7, 8] },
]

function yearBatch(year: number) {
  const start = new Date().getFullYear() - (year - 1)
  return `${start}-${start + 4}`
}

function DepartmentStudentsPageInner() {
  const params = useParams<{ department: string }>()
  const departmentSlug = params.department

  const deptQ = useExamQuery({
    queryKey: ["department", departmentSlug],
    queryFn: () => getDepartmentBySlug(departmentSlug),
  })

  const countsQ = useExamQuery({
    queryKey: ["students", departmentSlug, "counts"],
    queryFn: () => listStudents({ deptSlug: departmentSlug, page: 1, pageSize: 5000 }),
  })

  const dept = deptQ.data
  const students = countsQ.data?.rows ?? []

  const loading = deptQ.isLoading || countsQ.isLoading
  const error = deptQ.error ?? countsQ.error

  if (!loading && !dept) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Department not found.</p>
        <Link href="/examination-dashboard/students" className="inline-flex">
          <Button variant="outline">Back to departments</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link href="/examination-dashboard/students" className="hover:text-foreground">Students</Link>
            <ChevronRight className="size-4" />
            <span className="text-foreground">{dept?.code ?? "..."}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{dept?.name ?? "Department"}</h1>
          <p className="text-sm text-muted-foreground">Select a year and semester to manage student records.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{dept?.code ?? "—"}</Badge>
          <Button variant="outline" size="sm" onClick={() => { void deptQ.refetch(); void countsQ.refetch() }} disabled={deptQ.isFetching || countsQ.isFetching}>
            <RefreshCw className={`size-4 ${(deptQ.isFetching || countsQ.isFetching) ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive/40">
          <CardContent className="p-4 text-sm text-destructive">{error.message}</CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardHeader><Skeleton className="h-10 w-40" /></CardHeader><CardContent className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent></Card>
            ))
          : YEARS.map((year) => {
              const yearStudents = students.filter((s) => s.year === year.year)
              const active = yearStudents.filter((s) => s.status === "active").length
              return (
                <Card key={year.slug} className="h-full">
                  <CardHeader className="space-y-3 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <GraduationCap className="size-5" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{year.label}</CardTitle>
                          <p className="text-xs text-muted-foreground">{yearBatch(year.year)}</p>
                        </div>
                      </div>
                      <Badge variant="secondary">Current</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>{yearStudents.length} students</span>
                      <span>{active} active</span>
                    </div>
                    <div className="grid gap-2">
                      {year.semesters.map((sem) => {
                        const semCount = yearStudents.filter((s) => s.semester === sem).length
                        return (
                          <Link
                            key={sem}
                            href={`/examination-dashboard/students/${departmentSlug}/${year.slug}?semester=${sem}`}
                            className="group flex items-center justify-between rounded-md border bg-background px-3 py-2.5 text-sm transition-colors hover:border-primary/40 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="inline-flex items-center gap-2 font-medium">
                              <BookOpen className="size-4 text-muted-foreground" />Semester {sem}
                            </span>
                            <span className="inline-flex items-center gap-2 text-muted-foreground">
                              {semCount}
                              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </Link>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
      </div>
    </div>
  )
}

export default function DepartmentStudentsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading department...</div>}>
      <DepartmentStudentsPageInner />
    </Suspense>
  )
}
