import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ConsoleNav } from "@/components/layout/console-nav";
import { requireUser } from "@/lib/guard";

const ITEMS = [
  { href: "/me", label: "ภาพรวม" },
  { href: "/me/bookings", label: "คิวของฉัน" },
  { href: "/me/points", label: "แต้มสะสม" },
  { href: "/me/chat", label: "แชตกับร้าน" },
  { href: "/me/profile", label: "ข้อมูลส่วนตัว" },
];

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  await requireUser();

  return (
    <div className="flex min-h-dvh w-full flex-col">
      <SiteHeader />

      <div className="border-b border-nb-border bg-nb-surface">
        <div className="mx-auto w-full max-w-7xl px-2 sm:px-4">
          <ConsoleNav groups={[{ items: ITEMS }]} orientation="horizontal" />
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
