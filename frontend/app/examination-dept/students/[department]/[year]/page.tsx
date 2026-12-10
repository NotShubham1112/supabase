import { Suspense } from "react"
import { StudentsManager } from "./students-manager"

export default function YearStudentListPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading students...</div>}>
      <StudentsManager />
    </Suspense>
  )
}
