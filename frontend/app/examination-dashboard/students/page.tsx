"use client"

import Link from "next/link"
import { Building2, ChevronRight, RefreshCw, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useExamQuery } from "../_lib/query"
import { listDepartmentSummaries } from "../_lib/db/students"

function CardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i} className="h-full">
          <CardHeader className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-full" />
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-14" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function ExaminationStudentsPage() {
  const { data, error, isLoading, refetch, isFetching } = useExamQuery({
    queryKey: ["departments", "summaries"],
    queryFn: listDepartmentSummaries,
  })

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
          <p className="text-sm text-muted-foreground">
            Select a department to view students by year and semester. Data loads from Supabase when configured.
          </p>
        </div>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching} className="w-full sm:w-auto">
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error ? (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium text-destructive">Could not load departments</p>
              <p className="text-sm text-muted-foreground">{error.message}</p>
            </div>
            <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <CardsSkeleton />
      ) : !data || data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Building2 className="size-5 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">No departments found</p>
              <p className="text-sm text-muted-foreground">
                Add departments in Supabase (see _lib/schema.sql) or configure environment variables.
              </p>
            </div>
            <Button variant="outline" onClick={() => void refetch()}>Refresh</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((dept) => (
            <Link key={dept.slug} href={`/examination-dashboard/students/${dept.slug}`} className="group outline-none">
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
                    <CardDescription>View year-wise student records, promotion, and exam data.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{dept.total} students</span>
                    <span>{dept.active} active</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    Open <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
