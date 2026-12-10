import { Suspense } from "react"
import { AccountantSidebar } from "@/components/accountant/layout/accountant-sidebar"
import { AccountantSiteHeader } from "@/components/accountant/layout/accountant-site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { RoleProvider } from "@/components/erp/role-context"
import { DataProvider } from "@/components/erp/data-context"
import { RoleGate } from "@/components/erp/role-gate"

export default function AccountantLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleProvider>
      <DataProvider>
        <RoleGate allow={["Accountant", "Principal", "Administrator"]}>
          <SidebarProvider
            style={
              {
                "--sidebar-width": "calc(var(--spacing) * 72)",
                "--header-height": "calc(var(--spacing) * 12)",
              } as React.CSSProperties
            }
          >
            <Suspense fallback={<div className="w-(--sidebar-width)" />}>
              <AccountantSidebar variant="inset" />
            </Suspense>
            <SidebarInset>
              <Suspense fallback={<div className="h-(--header-height) border-b" />}>
                <AccountantSiteHeader />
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
        </RoleGate>
      </DataProvider>
    </RoleProvider>
  )
}
