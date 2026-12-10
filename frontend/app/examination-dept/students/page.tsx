import Link from "next/link"
import { Building2, ChevronRight, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { examDepartments, examStudents } from "@/components/examination-dept/exam-data"

export default function ExaminationStudentsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
        <p className="text-sm text-muted-foreground">Select a department to view students by year and batch.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {examDepartments.map((dept) => {
          const count = examStudents.filter((s) => s.departmentSlug === dept.slug).length
          const active = examStudents.filter((s) => s.departmentSlug === dept.slug && s.status === "Active").length
          return (
            <Link key={dept.slug} href={`/examination-dept/students/${dept.slug}`} className="group outline-none">
              <Card className="h-full transition-all group-hover:border-primary/40 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
                <CardHeader className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Building2 className="size-5" />
                    </div>
                    <Badge variant="secondary">{dept.code}</Badge>
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-base leading-snug">{dept.name}</CardTitle>
                    <CardDescription>View year-wise student records and exam data.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{count} students</span>
                    <span>{active} active</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    Open <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
