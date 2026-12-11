"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  LayoutDashboard, GraduationCap, Users, Building2, BookOpen, Library,
  CalendarRange, CalendarClock, ClipboardCheck, FilePenLine, Award,
  IndianRupee, Megaphone, FileText, ChartColumn, Shield, Settings2, type LucideIcon,
} from "lucide-react"
import { navByRole } from "@/lib/erp/navigation"
import { useRole } from "@/components/erp/role-context"

const icons: Record<string, LucideIcon> = {
  LayoutDashboard, GraduationCap, Users, Building2, BookOpen, Library,
  CalendarRange, CalendarClock, ClipboardCheck, FilePenLine, Award,
  IndianRupee, Megaphone, FileText, ChartColumn, Shield, Settings2,
}

export function NavMain() {
  const pathname = usePathname()
  const { role } = useRole()
  const groups = navByRole[role]
  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const Icon = icons[item.icon]
                const active = item.url === "/principal-dashboard" ? pathname === item.url : pathname.startsWith(item.url)
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton isActive={active} tooltip={item.title} render={<Link href={item.url} />}>
                      {Icon ? <Icon /> : null}
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}
