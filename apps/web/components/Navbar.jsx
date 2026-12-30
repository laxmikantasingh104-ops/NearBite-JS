'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Shield,
  Store,
  User,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/hooks/useLocation';

const DESKTOP_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/explore', label: 'Explore' },
  { href: '/categories', label: 'Categories' },
  { href: '/map', label: 'Map' },
  { href: '/favorites', label: 'Favorites' },
  { href: '/owner', label: 'For Businesses' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const { location, openLocationModal } = useLocation();

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e7dfd4] bg-[#faf7f2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand + Location */}
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e85d22] text-white shadow-sm">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <span className="font-display block text-lg font-extrabold tracking-tight text-[#1f1d1a]">
                  NEAR<span className="text-[#e85d22]">BITE</span>
                </span>
                <span className="hidden text-[10px] font-medium tracking-wide text-[#635c54] sm:block">
                  Find food. Find nearby.
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={openLocationModal}
              className="flex max-w-[180px] items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-3 py-1.5 text-xs font-medium text-[#1f1d1a] transition hover:border-[#e85d22] sm:max-w-[230px]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#e85d22]" />
              <span className="truncate">{location.area || location.label}</span>
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {DESKTOP_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${
                  isActive(link.href)
                    ? 'bg-[#fff1e9] text-[#cf4e18]'
                    : 'text-[#635c54] hover:bg-[#f3ede4] hover:text-[#1f1d1a]'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="hidden items-center gap-1 rounded-full border border-[#e7dfd4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1d1a] hover:bg-[#f3ede4] sm:inline-flex"
                  >
                    <Shield className="h-3.5 w-3.5 text-[#e85d22]" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1d1a] hover:border-[#e85d22]"
                >
                  <User className="h-3.5 w-3.5 text-[#e85d22]" />
                  <span className="hidden max-w-[100px] truncate sm:inline">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-full p-2 text-[#635c54] hover:bg-[#f3ede4] hover:text-[#1f1d1a]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1f1d1a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3a352f]"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e7dfd4] bg-white/95 pb-safe lg:hidden"
        aria-label="Mobile navigation"
      >
        {[
          { href: '/', label: 'Home', Icon: Home },
          { href: '/explore', label: 'Explore', Icon: Compass },
          { href: '/map', label: 'Map', Icon: Map },
          { href: '/favorites', label: 'Saved', Icon: Heart },
          { href: user ? '/profile' : '/auth/login', label: 'Profile', Icon: user ? LayoutDashboard : Store },
        ].map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? 'text-[#e85d22]' : 'text-[#635c54]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
