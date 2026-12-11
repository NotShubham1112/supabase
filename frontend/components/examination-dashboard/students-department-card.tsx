import Link from "next/link"
import { Building2, ChevronRight, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ExamDepartment } from "./exam-data"

type Props = {
  department: ExamDepartment
  total: number
  active: number
}

export function StudentsDepartmentCard({ department, total, active }: Props) {
  return (
    <Link href={`/examination-dashboard/students/${department.slug}`} className="group outline-none">
      <Card className="h-full transition-all group-hover:border-primary/40 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <CardHeader className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="size-5" />
            </div>
            <Badge variant="secondary">{department.code}</Badge>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-base leading-snug">{department.name}</CardTitle>
            <CardDescription>View year-wise student records and exam data.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{total} students</span>
            <span>{active} active</span>
          </div>
          <span className="inline-flex items-center gap-1 font-medium text-primary">
            Open <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </CardContent>
      </Card>
    </Link>
  )
}
