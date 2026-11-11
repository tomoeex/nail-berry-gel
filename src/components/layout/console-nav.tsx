"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface ConsoleNavItem {
  href: string;
  label: string;
  badge?: number;
}

export interface ConsoleNavGroup {
  /** หัวข้อกลุ่มเมนู เว้นว่างได้ถ้าไม่ต้องการหัวข้อ */
  title?: string;
  items: ConsoleNavItem[];
}

interface ConsoleNavProps {
  groups: ConsoleNavGroup[];
  orientation?: "vertical" | "horizontal";
}

export function ConsoleNav({ groups, orientation = "vertical" }: ConsoleNavProps) {
  const pathname = usePathname();
  const all = groups.flatMap((group) => group.items);

  /** เลือกเมนูที่ตรงกับ path ยาวที่สุดเพียงอันเดียว ไม่ให้เมนูแม่สว่างค้างตอนอยู่หน้าลูก */
  const activeHref = all
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  if (orientation === "horizontal") {
    return (
      <nav aria-label="เมนูระบบ">
        <ul className="nb-scroll flex gap-1 overflow-x-auto px-2 py-2">
          {all.map((item) => (
            <li key={item.href} className="shrink-0">
              <NavLink item={item} active={item.href === activeHref} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="เมนูระบบ" className="pb-6">
      {groups.map((group, index) => (
        <div key={group.title ?? index} className="px-3 pb-3">
          {group.title ? (
            <p className="px-3 pt-3 pb-1.5 text-xs font-semibold tracking-wide text-nb-muted">
              {group.title}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={item.href === activeHref} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NavLink({ item, active }: { item: ConsoleNavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center justify-between gap-2 rounded-[2px] px-3 py-2.5 text-sm whitespace-nowrap transition-colors",
        active
          ? "bg-nb-yellow font-semibold text-nb-ink shadow-[inset_3px_0_0_var(--color-nb-red)]"
          : "font-medium text-nb-body hover:bg-nb-soft",
      )}
    >
      <span>{item.label}</span>
      {item.badge ? (
        <span className="min-w-6 rounded-full bg-nb-red px-1.5 text-center text-xs font-semibold text-white">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}
