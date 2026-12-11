"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, Users, FileText, IndianRupee, CreditCard, Clock3, History,
  BarChart3, Building2, Settings, GraduationCap, UserCircle,
} from "lucide-react"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar"

const groups = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/accountant-dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Student Management",
    items: [
      { title: "Students", url: "/accountant-dashboard/students", icon: Users },
      { title: "Student Documents", url: "/accountant-dashboard/documents", icon: FileText },
    ],
  },
  {
    label: "Finance",
    items: [
      { title: "Fee Overview", url: "/accountant-dashboard/fees", icon: IndianRupee },
      { title: "Fee Collection", url: "/accountant-dashboard/fees/collection", icon: CreditCard },
      { title: "Pending Fees", url: "/accountant-dashboard/fees/pending", icon: Clock3 },
      { title: "Payment History", url: "/accountant-dashboard/fees/history", icon: History },
    ],
  },
  {
    label: "Reports",
    items: [
      { title: "Fee Reports", url: "/accountant-dashboard/reports/fee-reports", icon: BarChart3 },
      { title: "Department Reports", url: "/accountant-dashboard/reports/department-reports", icon: Building2 },
    ],
  },
  {
    label: "Account",
    items: [
      { title: "Profile", url: "/accountant-dashboard/settings", icon: UserCircle },
      { title: "Settings", url: "/accountant-dashboard/settings", icon: Settings },
    ],
  },
] as const

export function AccountantSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="h-11 gap-3 px-3 transition-colors" render={<Link href="/accountant-dashboard" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="size-4" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold">YBIT</span>
                <span className="text-xs font-normal text-muted-foreground">Accountant</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="px-3 text-[11px] uppercase tracking-wide">{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const active = pathname === item.url || (item.url !== "/accountant-dashboard" && pathname.startsWith(item.url + "/"))
                  return (
                    <SidebarMenuItem key={item.title + item.url}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={item.title}
                        render={<Link href={item.url} />}
                        className="h-10 gap-3 rounded-lg px-3 text-sm transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent/90 data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-[1.1rem]"
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={{ name: "Accounts Office", email: "accounts@ybit.edu", avatar: "" }} />
      </SidebarFooter>
    </Sidebar>
  )
}
