"use client"

import * as React from "react"
import Link from "next/link"
import { NavMain } from "@/components/dashboard/nav-main"
import { NavUser } from "@/components/dashboard/nav-user"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar"
import { GraduationCap } from "lucide-react"
import { useRole } from "@/components/erp/role-context"
import { getDefaultRoute } from "@/lib/erp/navigation"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { role } = useRole()
  const home = getDefaultRoute(role)
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="data-[slot=sidebar-menu-button]:p-1.5!" render={<Link href={home} />}>
              <GraduationCap className="size-5!" />
              <span className="text-base font-bold">YBIT</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={{ name: "User", email: "", avatar: "" }} />
      </SidebarFooter>
    </Sidebar>
  )
}
