import { notFound } from "next/navigation"
import { requireArea } from "@/lib/auth/guards"
import StudentDetailClient from "./student-detail-client"

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireArea("dashboard")
  const { id } = await params
  if (!id) notFound()
  return <StudentDetailClient id={id} />
}