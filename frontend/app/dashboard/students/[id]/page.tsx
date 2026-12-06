import StudentDetailClient from "./student-detail-client"
import { RoleGate } from "@/components/erp/role-gate"

export function generateStaticParams() {
  return ["s1","s2","s3","s4","s5","s6","s7","s8"].map((id) => ({ id }))
}

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}><StudentDetailClient id={id} /></RoleGate>
}
