import Link from "next/link";
import { ConsoleNav, type ConsoleNavGroup } from "./console-nav";
import { BRAND } from "@/config/brand";
import { roleLabel, type SessionUser } from "@/lib/guard";
import { logoutAction } from "@/server/actions/auth-actions";

interface ConsoleShellProps {
  user: SessionUser;
  title: string;
  subtitle?: string;
  groups: ConsoleNavGroup[];
  children: React.ReactNode;
}

/**
 * โครงหน้าจอระบบหลังร้าน (เจ้าของร้าน / ผู้ดูแลระบบ)
 * --------------------------------------------------------------------------
 * จอคอม (>= 1024px) : เมนูเป็นแถบข้างติดขอบซ้าย เนื้อหาเต็มความกว้างที่เหลือ
 * ไอแพด (768-1023)  : เมนูเปลี่ยนเป็นแท็บแนวนอนด้านบน เพื่อให้เนื้อหากว้างพอ
 * มือถือ (< 768px)  : แท็บแนวนอนเลื่อนได้ เนื้อหาเรียงลงมาเป็นคอลัมน์เดียว
 */
export function ConsoleShell({ user, title, subtitle, groups, children }: ConsoleShellProps) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-nb-paper">
      <header className="flex items-center gap-3 bg-nb-blue px-4 py-2.5 text-white lg:px-6">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoMark}
            alt=""
            aria-hidden="true"
            className="size-7 rounded-[2px] bg-white object-contain"
          />
          <span className="text-base font-semibold italic">nail_berry.gel</span>
        </Link>
        <span className="hidden border-l border-white/40 pl-3 text-sm opacity-90 sm:inline">
          {title}
        </span>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <span className="hidden text-sm leading-tight sm:block sm:text-right">
            <span className="block font-semibold">{user.name}</span>
            <span className="block text-xs opacity-80">{roleLabel(user.role)}</span>
          </span>
          <Link
            href="/"
            className="hidden border border-white/60 px-3 py-1.5 text-sm font-medium hover:bg-white hover:text-nb-blue md:inline-block"
          >
            ดูหน้าร้าน
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="border border-white/60 px-3 py-1.5 text-sm font-medium hover:bg-white hover:text-nb-blue"
            >
              ออกจากระบบ
            </button>
          </form>
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col lg:flex-row">
        {/* เมนูแถบข้าง เฉพาะจอคอม */}
        <aside className="hidden border-r border-nb-border bg-nb-surface lg:block lg:w-64 lg:shrink-0">
          <div className="sticky top-0">
            <div className="px-5 pt-5 pb-3">
              <p className="nb-display text-lg">{title}</p>
              {subtitle ? <p className="text-sm text-nb-muted">{subtitle}</p> : null}
            </div>
            <ConsoleNav groups={groups} />
          </div>
        </aside>

        {/* แท็บแนวนอน สำหรับไอแพดและมือถือ */}
        <div className="border-b border-nb-border bg-nb-surface lg:hidden">
          <ConsoleNav groups={groups} orientation="horizontal" />
        </div>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
