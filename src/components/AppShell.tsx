"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { Icon, type IconName } from "./icons";
import NotificationBell from "./NotificationBell";
import SessionKeepAlive from "./SessionKeepAlive";
import UserMenu from "./UserMenu";

type NavLink = { href: string; label: string; icon: IconName };

// Role -> nav links. Only routes that actually exist are listed here.
const NAV: Record<Role, NavLink[]> = {
  OWNER: [
    { href: "/calendar", label: "Calendar", icon: "calendar" },
    { href: "/kpi", label: "Dashboard", icon: "dashboard" },
    { href: "/billing", label: "Billing", icon: "billing" },
    { href: "/users", label: "Team", icon: "users" },
  ],
  ADMIN: [
    { href: "/calendar", label: "Calendar", icon: "calendar" },
    { href: "/clients", label: "Clients", icon: "pin" },
    { href: "/assign", label: "Assign", icon: "clipboard" },
    { href: "/review", label: "Review", icon: "check" },
    { href: "/billing", label: "Billing", icon: "billing" },
    { href: "/materials", label: "Materials", icon: "box" },
    { href: "/estimates", label: "Estimates", icon: "file" },
    { href: "/users", label: "Team", icon: "users" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ],
  WORKER: [
    { href: "/calendar", label: "My schedule", icon: "calendar" },
    { href: "/worker", label: "My tasks", icon: "tasks" },
    { href: "/estimates", label: "Estimates", icon: "file" },
  ],
};

/**
 * The nav row. The current page is marked by weight plus a teal rule along the
 * bar's bottom edge (not colour alone), and inactive links stay at a tinted
 * blue-white that still clears 4.5:1 on navy-900.
 */
function NavLinks({
  links,
  pathname,
  className,
}: {
  links: NavLink[];
  pathname: string;
  className: string;
}) {
  // On a phone the row scrolls sideways, so bring the current page into view
  // rather than leaving "Billing" or "Settings" hidden past the right edge.
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav ref={ref} aria-label="Main" className={`${className} h-12 self-stretch xl:h-auto`}>
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(link.href + "/");
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3 text-sm transition after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t-sm ${
              active
                ? "font-semibold text-white after:bg-teal-500"
                : "font-medium text-chrome-100/80 hover:text-white hover:after:bg-white/25"
            }`}
          >
            <Icon name={link.icon} size={16} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({
  role,
  name,
  children,
}: {
  role: Role;
  name: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const links = NAV[role];

  return (
    <div className="flex-1">
      {/* Renews the session cookie while this tab is in use — see the component. */}
      <SessionKeepAlive />
      {/* First stop for keyboard users: jumps past up to nine nav links. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:font-semibold focus:text-navy-900 focus:shadow-lift"
      >
        Skip to content
      </a>
      {/* One solid navy bar: logo, nav, and account share a single row on
          desktop. Below xl the nav drops to its own scrolling row rather than
          wrapping, so the header height never jumps between roles. */}
      <header className="sticky top-0 z-40 bg-navy-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 xl:h-16">
          <Link href="/calendar" className="shrink-0 py-3 xl:py-0">
            <img
              src="/logo-header.svg"
              alt="Complete Pool Service Inc."
              className="h-8 brightness-0 invert"
            />
          </Link>
          <NavLinks links={links} pathname={pathname} className="hidden xl:flex" />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <NotificationBell />
            <UserMenu name={name} role={role} />
          </div>
        </div>
        <div className="border-t border-white/10 xl:hidden">
          <NavLinks
            links={links}
            pathname={pathname}
            className="scroll-quiet relative mx-auto flex max-w-7xl overflow-x-auto px-2"
          />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
