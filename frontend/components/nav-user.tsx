"use client"

import {
  Avatar, AvatarFallback, AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar"
import { EllipsisVerticalIcon, CircleUserRoundIcon, BellIcon, LogOutIcon } from "lucide-react"
import { useRole } from "@/components/erp/role-context"
import { roleDescriptions } from "@/lib/mock-data/roles"
import Link from "next/link"

const roleEmails: Record<string, string> = {
  Principal: "principal@ybit.edu",
  Administrator: "admin@ybit.edu",
  Faculty: "faculty@ybit.edu",
  Accountant: "accounts@ybit.edu",
}

export function NavUser({ user }: { user: { name: string; email: string; avatar: string } }) {
  const { isMobile } = useSidebar()
  const { role } = useRole()
  const displayName = role === "Principal" ? "Dr. Rajiv Patil" : role === "Administrator" ? "Admin Office" : role === "Faculty" ? "Dr. Suresh Kulkarni" : role === "Accountant" ? "Accounts Office" : "ERP User"
  const email = roleEmails[role] ?? user.email
  const initials = displayName.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("")

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarImage src={user.avatar} alt={displayName} />
              <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              <span className="truncate text-xs text-muted-foreground">{role}</span>
            </div>
            <EllipsisVerticalIcon className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-56" side={isMobile ? "bottom" : "right"} align="end" sideOffset={4}>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="size-8 rounded-lg">
                    <AvatarImage src={user.avatar} alt={displayName} />
                    <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{displayName}</span>
                    <span className="truncate text-xs text-muted-foreground">{email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/dashboard/settings" />}>
                <CircleUserRoundIcon /> Profile & Settings
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/dashboard/announcements" />}>
                <BellIcon /> Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <LogOutIcon /> Sign out (backend pending)
            </DropdownMenuItem>
            <div className="px-2 py-1.5 text-[11px] text-muted-foreground">{roleDescriptions[role]}</div>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
