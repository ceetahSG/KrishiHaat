"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { Brand } from "@/components/brand/Logo";
import { useLogout } from "@/components/auth/use-logout";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PUBLIC_NAV_LINKS,
  ROLE_DASHBOARD_PATHS,
  ROLE_LABELS,
  isRole,
} from "@/lib/constants";
import { getFirstName } from "@/lib/format";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Sticky public navigation shared by every page in the public layout. */
export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { logout, pending: logoutPending } = useLogout();
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const open = openPath === pathname;
  const navRef = React.useRef<HTMLElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  const user = session?.user ?? null;
  const role = isRole(user?.role) ? user.role : "user";
  const roleLabel = ROLE_LABELS[role];
  const dashboardPath = ROLE_DASHBOARD_PATHS[role];
  const isSignedIn = Boolean(user);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPath(null);
        toggleRef.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (navRef.current?.contains(target)) {
        return;
      }
      // Radix menus portal outside the header; interacting with the mobile
      // theme dropdown should not dismiss the mobile navigation drawer.
      if (
        target instanceof Element &&
        target.closest(
          '[data-slot="dropdown-menu-content"], [data-radix-popper-content-wrapper]',
        )
      ) {
        return;
      }
      setOpenPath(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  function closeMobile() {
    setOpenPath(null);
  }

  return (
    <header
      ref={navRef}
      className={cn("kh-nav kh-nav--sticky", open && "is-open")}
      data-auth={isSignedIn ? "user" : "guest"}
    >
      <div className="container kh-nav__inner">
        <Brand href="/" />
        <nav className="kh-nav__links" aria-label="Primary">
          {PUBLIC_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="kh-nav__link"
              aria-current={
                isActivePath(pathname, link.href) ? "page" : undefined
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="kh-nav__actions">
          <ThemeToggle className="kh-nav__desktop-theme" />
          <div className="nav-auth nav-auth--guest">
            <Link className="btn btn--ghost" href="/login">
              Login
            </Link>
            <Link className="btn btn--primary" href="/register">
              Register
            </Link>
          </div>
          <div className="nav-auth nav-auth--user">
            {user ? (
              <div className="nav-user">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="nav-account" type="button">
                      <UserAvatar name={user.name} image={user.image} />
                      <span className="nav-account__meta">
                        <span className="nav-account__name">
                          {getFirstName(user.name)}
                        </span>
                        <span className="nav-account__role">{roleLabel}</span>
                      </span>
                      <ChevronDown className="icon" aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    id="nav-user-menu"
                    align="end"
                    sideOffset={8}
                    className="w-[15rem]"
                  >
                    <div className="nav-dropdown__head">
                      <UserAvatar name={user.name} image={user.image} />
                      <div className="min-w-0">
                        <strong className="truncate">{user.name}</strong>
                        <span className="truncate">{user.email}</span>
                      </div>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link href={dashboardPath}>
                        <LayoutDashboard className="icon" aria-hidden="true" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/profile">
                        <UserRound className="icon" aria-hidden="true" />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={logoutPending}
                      onSelect={(event) => {
                        event.preventDefault();
                        void logout();
                      }}
                    >
                      <LogOut className="icon" aria-hidden="true" />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : null}
          </div>

          <button
            ref={toggleRef}
            className="kh-nav__toggle"
            type="button"
            aria-expanded={open}
            aria-controls="nav-mobile"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenPath(open ? null : pathname)}
          >
            <Menu className="icon icon--menu" aria-hidden="true" />
            <X className="icon icon--close" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="kh-nav__mobile" id="nav-mobile">
        <nav className="kh-nav__mobile-links" aria-label="Mobile primary">
          {PUBLIC_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="kh-nav__mobile-link"
              aria-current={
                isActivePath(pathname, link.href) ? "page" : undefined
              }
              onClick={closeMobile}
            >
              {link.label}
              <ChevronRight className="icon" aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <div className="kh-nav__mobile-theme">
          <span>Theme</span>
          <ThemeToggle />
        </div>
        <div className="kh-nav__mobile-auth">
          {user ? (
            <div className="kh-mobile-user">
              <div className="kh-mobile-user__who">
                <UserAvatar name={user.name} image={user.image} />
                <div className="min-w-0">
                  <strong className="truncate">{user.name}</strong>
                  <span className="truncate">
                    {roleLabel} · {user.email}
                  </span>
                </div>
              </div>
              <Link
                className="btn btn--forest"
                href={dashboardPath}
                onClick={closeMobile}
              >
                Go to dashboard
              </Link>
              <Link
                className="btn btn--outline"
                href="/dashboard/profile"
                onClick={closeMobile}
              >
                Profile
              </Link>
              <button
                className="btn btn--ghost"
                type="button"
                disabled={logoutPending}
                onClick={() => {
                  closeMobile();
                  void logout();
                }}
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="kh-mobile-guest">
              <Link
                className="btn btn--outline"
                href="/login"
                onClick={closeMobile}
              >
                Login
              </Link>
              <Link
                className="btn btn--primary"
                href="/register"
                onClick={closeMobile}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
