"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  AccountMenu,
  AppContent,
  AppHeader,
  AppMain,
  AppShell,
  HeaderEnd,
  HeaderStart,
  MenuButton,
  PlatformsLink,
  ShellBackdrop,
  Sidebar,
  SidebarHeader,
  SidebarNav,
  navLinkClassName,
  useShell,
} from "@/components/ui/app-shell"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { NafLogo } from "@/components/naf-logo"
import { iconFor } from "./nav-icons"
import { T } from "@/lib/terms"
import type { NavGroup } from "./nav"

export interface ShellUser {
  profileHref: string
  name: string | null
  email: string
  roleLabel: string
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

function SidebarLinks({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname()
  const { setOpen } = useShell()
  return (
    <SidebarNav>
      {groups.map((group, gi) => (
        <div key={group.label ?? gi}>
          {group.label ? <div className="naf-nav-section">{group.label}</div> : null}
          {group.items.map((item) => {
            const Icon = iconFor(item.icon)
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={navLinkClassName(active)}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </SidebarNav>
  )
}

async function logout() {
  // naf-auth يردّ على نداء fetch بـ { ok, next } — والوجهة شبكة المنصات في المركز.
  const res = await fetch("/auth/logout", { method: "POST" })
  const data = (await res.json().catch(() => null)) as { next?: string } | null
  window.location.href = data?.next ?? "/"
}

export function PlatformShell({
  user,
  groups,
  platformsHref,
  children,
}: {
  user: ShellUser
  groups: NavGroup[]
  platformsHref: string
  children: React.ReactNode
}) {
  return (
    <AppShell>
      <Sidebar>
        <SidebarHeader>
          <NafLogo variant="mark" />
          <div>
            <div className="naf-sidebar-brand-name">{T.platformName}</div>
          </div>
        </SidebarHeader>
        <SidebarLinks groups={groups} />
      </Sidebar>
      <ShellBackdrop />
      <AppMain>
        <AppHeader>
          <HeaderStart>
            <MenuButton />
          </HeaderStart>
          <HeaderEnd>
            <PlatformsLink href={platformsHref} />
            <AccountMenu
              name={user.name}
              email={user.email}
              role={user.roleLabel}
              items={[{ label: T.nav.profile, href: user.profileHref }]}
              appearance={<ThemeToggle />}
              onLogout={logout}
            />
          </HeaderEnd>
        </AppHeader>
        <AppContent>{children}</AppContent>
      </AppMain>
    </AppShell>
  )
}

