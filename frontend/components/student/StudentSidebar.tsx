"use client"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
  User,
  Users,
  MapPin,
  GraduationCap,
  FileUp,
  Bell,
  Settings,
  LogOut,
} from "lucide-react"
import type { StudentSection } from "./types"

type NavItem = {
  id: StudentSection
  label: string
  icon: React.ElementType
}

const navItems: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "personal", label: "Personal Information", icon: User },
  { id: "family", label: "Family Information", icon: Users },
  { id: "address", label: "Address Details", icon: MapPin },
  { id: "education", label: "Education Details", icon: GraduationCap },
  { id: "documents", label: "Documents", icon: FileUp },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Settings", icon: Settings },
]

type StudentSidebarProps = React.ComponentProps<typeof Sidebar> & {
  active: StudentSection
  onNavigate: (section: StudentSection) => void
  unreadCount: number
}

export function StudentSidebar({
  active,
  onNavigate,
  unreadCount,
  ...props
}: StudentSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="data-[slot=sidebar-menu-button]:!p-2"
              onClick={() => onNavigate("overview")}
            >
              <div className="flex aspect-square size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <GraduationCap className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold">YBIT</span>
                <span className="truncate text-xs text-muted-foreground">Student Portal</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup className="py-2">
          <SidebarGroupLabel className="px-2 text-[11px] tracking-wide">Student Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = active === item.id
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={isActive}
                      onClick={() => onNavigate(item.id)}
                      className="h-10 rounded-lg px-3"
                    >
                      <Icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.id === "notifications" && unreadCount > 0 ? (
                      <SidebarMenuBadge className="top-2.5 bg-primary text-primary-foreground">
                        {unreadCount}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-2 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Logout (UI only)"
              onClick={() => onNavigate("overview")}
              className="h-10 rounded-lg px-3"
            >
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="px-3 pt-1 text-[10px] leading-relaxed text-muted-foreground group-data-[collapsible=icon]:hidden">
          Logout is display-only in this prototype.
        </p>
      </SidebarFooter>
    </Sidebar>
  )
}

export { navItems }
