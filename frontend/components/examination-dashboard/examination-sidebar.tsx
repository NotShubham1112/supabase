"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Users,
  BarChart3,
  BookOpenCheck,
  Armchair,
  FileBarChart2,
  ClipboardPenLine,
  GraduationCap,
} from "lucide-react"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const items = [
  { title: "Students", url: "/examination-dashboard/students", icon: Users },
  { title: "Analytics", url: "/examination-dashboard/analytics", icon: BarChart3 },
  { title: "Course Selection", url: "/examination-dashboard/course-selection", icon: BookOpenCheck },
  { title: "Exam Seat Allotment", url: "/examination-dashboard/exam-seat-allotment", icon: Armchair },
  { title: "Reports", url: "/examination-dashboard/reports", icon: FileBarChart2 },
  { title: "Marks Entering", url: "/examination-dashboard/marks-entering", icon: ClipboardPenLine },
] as const

export function ExaminationSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="h-11 gap-3 px-3 transition-colors" render={<Link href="/examination-dashboard/students" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="size-4" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold">YBIT</span>
                <span className="text-xs font-normal text-muted-foreground">Examination Dept</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[11px] uppercase tracking-wide">Examination Department</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => {
                const active = pathname === item.url || pathname.startsWith(item.url + "/")
                return (
                  <SidebarMenuItem key={item.title}>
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
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={{ name: "Examination Dept", email: "exam@ybit.edu", avatar: "" }} />
      </SidebarFooter>
    </Sidebar>
  )
}
