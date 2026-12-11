import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth/session"
import { defaultRouteFor } from "@/lib/auth/roles"

export const instant = false

export default async function Home() {
  const session = await getSession()
  if (!session) redirect("/login")
  redirect(defaultRouteFor(session.primaryRole))
}
