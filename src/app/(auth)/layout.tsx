import Link from "next/link";
import { BRAND } from "@/config/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="nb-grain grid min-h-dvh place-items-center bg-nb-paper px-4 py-10">
      <main className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.logoMark}
            alt=""
            aria-hidden="true"
            className="size-12 rounded-[2px] object-contain"
          />
          <span className="text-lg font-semibold italic">{BRAND.name}</span>
        </Link>
        {children}
      </main>
    </div>
  );
}
