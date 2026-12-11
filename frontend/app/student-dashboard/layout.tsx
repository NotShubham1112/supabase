import { SessionProvider } from "@/components/auth/session-provider"
import { requireArea } from "@/lib/auth/guards"

export const instant = false

export default async function StudentDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireArea("student")
  return <SessionProvider session={session}>{children}</SessionProvider>
}
