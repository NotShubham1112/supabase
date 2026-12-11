import { Suspense } from "react"
import { ExaminationSidebar } from "@/components/examination-dashboard/examination-sidebar"
import { ExaminationSiteHeader } from "@/components/examination-dashboard/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { SessionProvider } from "@/components/auth/session-provider"
import { DataProvider } from "@/components/erp/data-context"
import { requireArea } from "@/lib/auth/guards"
import { ExamQueryProvider } from "./providers"

export const instant = false

export default async function ExaminationDeptLayout({ children }: { children: React.ReactNode }) {
  const session = await requireArea("examination")
  return (
    <SessionProvider session={session}>
      <DataProvider>
        <ExamQueryProvider>
          <SidebarProvider
            style={
              {
                "--sidebar-width": "calc(var(--spacing) * 72)",
                "--header-height": "calc(var(--spacing) * 12)",
              } as React.CSSProperties
            }
          >
            <Suspense fallback={<div className="w-(--sidebar-width)" />}>
              <ExaminationSidebar variant="inset" />
            </Suspense>
            <SidebarInset>
              <Suspense fallback={<div className="h-(--header-height) border-b" />}>
                <ExaminationSiteHeader />
              </Suspense>
              <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-2">
                  <div className="flex flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6">
                    {children}
                  </div>
                </div>
              </div>
            </SidebarInset>
          </SidebarProvider>
        </ExamQueryProvider>
      </DataProvider>
    </SessionProvider>
  )
}
