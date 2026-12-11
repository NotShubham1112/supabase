import Link from "next/link"
import { CalendarDays, GraduationCap, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ExamYear } from "./exam-data"

type Props = {
  departmentSlug: string
  year: ExamYear
  total: number
  active: number
}

export function YearSelector({ departmentSlug, year, total, active }: Props) {
  return (
    <Link href={`/examination-dashboard/students/${departmentSlug}/${year.slug}`} className="group outline-none">
      <Card className="h-full transition-all group-hover:border-primary/40 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <CardHeader className="space-y-3 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="size-4" />
            </div>
            <Badge variant={year.slug === "passout" ? "outline" : "secondary"}>{year.slug === "passout" ? "Archive" : "Current"}</Badge>
          </div>
          <div>
            <CardTitle className="text-base">{year.label}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />{year.batch}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Users className="size-4" />{total}</span>
          <span className="text-muted-foreground">{active} active</span>
        </CardContent>
      </Card>
    </Link>
  )
}
