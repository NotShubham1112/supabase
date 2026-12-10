import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { Suspense } from "react"
import { StudentListTable } from "@/components/examination-dept/student-list-table"
import { examDepartments, examYears, getDepartment, getStudents, getYear } from "@/components/examination-dept/exam-data"

export function generateStaticParams() {
  return examDepartments.flatMap((d) => examYears.map((y) => ({ department: d.slug, year: y.slug })))
}

export default async function YearStudentListPage({
  params,
  searchParams,
}: {
  params: Promise<{ department: string; year: string }>
  searchParams: Promise<{ semester?: string }>
}) {
  const { department: departmentSlug, year: yearSlug } = await params
  const department = getDepartment(departmentSlug)
  const year = getYear(yearSlug)
  if (!department || !year) notFound()

  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading students...</div>}>
      <YearStudentListContent departmentSlug={department.slug} yearSlug={year.slug} searchParams={searchParams} />
    </Suspense>
  )
}

async function YearStudentListContent({
  departmentSlug,
  yearSlug,
  searchParams,
}: {
  departmentSlug: string
  yearSlug: string
  searchParams: Promise<{ semester?: string }>
}) {
  const { semester: semesterParam } = await searchParams
  const department = getDepartment(departmentSlug)
  const year = getYear(yearSlug)
  if (!department || !year) notFound()

  const parsed = semesterParam ? Number(semesterParam) : undefined
  const semester = parsed !== undefined && year.semesters.includes(parsed) ? parsed : undefined
  const students = semester !== undefined ? getStudents(department.slug, year.slug, semester) : getStudents(department.slug, year.slug)
  const title = semester !== undefined ? `${department.name} · ${year.label} · Semester ${semester}` : `${department.name} · ${year.label}`

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/examination-dept/students" className="hover:text-foreground">Students</Link>
          <ChevronRight className="size-4" />
          <Link href={`/examination-dept/students/${department.slug}`} className="hover:text-foreground">{department.short}</Link>
          <ChevronRight className="size-4" />
          {semester !== undefined ? (
            <>
              <Link href={`/examination-dept/students/${department.slug}/${year.slug}`} className="hover:text-foreground">{year.label}</Link>
              <ChevronRight className="size-4" />
              <span className="text-foreground">Semester {semester}</span>
            </>
          ) : (
            <span className="text-foreground">{year.label}</span>
          )}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">Batch {year.batch}. Manage exam-facing student records for this cohort.</p>
      </div>

      <StudentListTable students={students} departmentName={department.name} yearLabel={semester !== undefined ? `${year.label} (Sem ${semester})` : year.label} />
    </div>
  )
}
