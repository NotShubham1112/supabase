import { AppSidebar } from "@/components/principal-dashboard/app-sidebar"
import { SiteHeader } from "@/components/principal-dashboard/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { SessionProvider } from "@/components/auth/session-provider"
import { DataProvider } from "@/components/erp/data-context"
import { requireArea } from "@/lib/auth/guards"

export const instant = false

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireArea("dashboard")
  return (
    <SessionProvider session={session}>
      <DataProvider>
        <SidebarProvider
          style={
            {
              "--sidebar-width": "calc(var(--spacing) * 72)",
              "--header-height": "calc(var(--spacing) * 12)",
            } as React.CSSProperties
          }
        >
          <AppSidebar />
          <SidebarInset>
            <SiteHeader />
            <div className="flex flex-1 flex-col">
              <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
                {children}
              </div>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </DataProvider>
    </SessionProvider>
  )
}
