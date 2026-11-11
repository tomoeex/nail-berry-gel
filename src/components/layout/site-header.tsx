import Link from "next/link";
import { BRAND } from "@/config/brand";
import { currentUser, homeForRole, roleLabel } from "@/lib/guard";
import { logoutAction } from "@/server/actions/auth-actions";

const NAV = [
  { href: "/", label: "หน้าหลัก" },
  { href: "/services", label: "บริการและราคา" },
  { href: "/gallery", label: "ผลงาน" },
  { href: "/promotions", label: "โปรโมชัน" },
  { href: "/contact", label: "ติดต่อเรา" },
];

export async function SiteHeader() {
  const user = await currentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-nb-border bg-nb-surface/95 backdrop-blur">
      <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoMark}
            alt=""
            aria-hidden="true"
            className="size-9 rounded-[2px] object-contain"
          />
          <span className="text-lg font-semibold italic">{BRAND.name}</span>
        </Link>

        <nav aria-label="เมนูหลัก" className="order-3 w-full md:order-none md:w-auto">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  className="font-medium decoration-nb-red decoration-2 underline-offset-8 hover:underline"
                  href={item.href}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link
                href={homeForRole(user.role)}
                className="hidden text-sm leading-tight sm:block sm:text-right"
              >
                <span className="block font-semibold">{user.name}</span>
                <span className="block text-xs text-nb-muted">{roleLabel(user.role)}</span>
              </Link>
              <Link href="/booking" className="nb-btn nb-btn-red nb-btn-sm">
                จองคิว
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="nb-btn nb-btn-quiet">
                  ออกจากระบบ
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="nb-btn nb-btn-quiet">
                เข้าสู่ระบบ
              </Link>
              <Link href="/booking" className="nb-btn nb-btn-red nb-btn-sm">
                จองคิว
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
