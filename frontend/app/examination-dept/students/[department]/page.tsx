import Link from "next/link"
import { notFound } from "next/navigation"
import { BookOpen, ChevronRight, GraduationCap } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { examDepartments, examYears, getDepartment, getStudents } from "@/components/examination-dept/exam-data"

export function generateStaticParams() {
  return examDepartments.map((d) => ({ department: d.slug }))
}

export default async function DepartmentStudentsPage({
  params,
}: {
  params: Promise<{ department: string }>
}) {
  const { department: departmentSlug } = await params
  const department = getDepartment(departmentSlug)
  if (!department) notFound()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link href="/examination-dept/students" className="hover:text-foreground">Students</Link>
            <ChevronRight className="size-4" />
            <span className="text-foreground">{department.short}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{department.name}</h1>
          <p className="text-sm text-muted-foreground">Select a year and semester to view students.</p>
        </div>
        <Badge variant="secondary">{department.code}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {examYears.map((year) => {
          const yearStudents = getStudents(department.slug, year.slug)
          const active = yearStudents.filter((s) => s.status === "Active").length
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
                      <p className="text-xs text-muted-foreground">{year.batch}</p>
                    </div>
                  </div>
                  <Badge variant={year.slug === "passout" ? "outline" : "secondary"}>{year.slug === "passout" ? "Archive" : "Current"}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{yearStudents.length} students</span>
                  <span>{active} active</span>
                </div>
                <div className="grid gap-2">
                  {year.semesters.length > 0 ? year.semesters.map((sem, idx) => {
                    const semCount = getStudents(department.slug, year.slug, sem).length
                    const ongoing = idx === 0
                    return ongoing ? (
                      <Link
                        key={sem}
                        href={`/examination-dept/students/${department.slug}/${year.slug}?semester=${sem}`}
                        className="group flex items-center justify-between rounded-md border bg-background px-3 py-2.5 text-sm transition-colors hover:border-primary/40 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <BookOpen className="size-4 text-muted-foreground" />Semester {sem}
                        </span>
                        <span className="inline-flex items-center gap-2 text-muted-foreground">
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">Ongoing</Badge>
                          {semCount}
                          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    ) : (
                      <div
                        key={sem}
                        aria-disabled="true"
                        className="flex cursor-not-allowed items-center justify-between rounded-md border border-dashed bg-muted/20 px-3 py-2.5 text-sm text-muted-foreground"
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <BookOpen className="size-4" />Semester {sem}
                        </span>
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">Not started</Badge>
                      </div>
                    )
                  }) : (
                    <Link
                      href={`/examination-dept/students/${department.slug}/${year.slug}`}
                      className="group flex items-center justify-between rounded-md border bg-background px-3 py-2.5 text-sm transition-colors hover:border-primary/40 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <BookOpen className="size-4 text-muted-foreground" />Passout Records
                      </span>
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        {yearStudents.length}
                        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
