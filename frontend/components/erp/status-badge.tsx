"use client"
import { Badge } from "@/components/ui/badge"

const variants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  Active: "secondary", Inactive: "outline", Archived: "outline", Draft: "outline", Published: "secondary",
  Completed: "secondary", Scheduled: "secondary", Pending: "outline", Paid: "secondary", Partial: "outline",
  Overdue: "destructive", Failed: "destructive", Pass: "secondary", Fail: "destructive",
  Present: "secondary", Absent: "destructive", Late: "outline", "On Leave": "outline", Graduated: "outline",
  Withdrawn: "destructive", Upcoming: "outline", Enrolled: "secondary", Promoted: "secondary", Cancelled: "destructive",
  Expired: "destructive", Important: "outline", Urgent: "destructive", Normal: "outline",
  Unpaid: "destructive", Overpaid: "destructive", Verified: "secondary", Rejected: "destructive", "Pending Verification": "outline", Recorded: "secondary",
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge variant={variants[status] ?? "outline"}>{status}</Badge>
}
