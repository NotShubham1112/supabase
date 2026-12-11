import { AnalyticsDashboard } from "@/components/examination-dashboard/analytics-dashboard"

export default function AnalyticsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Examination performance overview. Criteria and live data wiring to be added.</p>
      </div>
      <AnalyticsDashboard />
    </div>
  )
}
