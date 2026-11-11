import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Kanit } from "next/font/google";
import { BRAND } from "@/config/brand";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

/** ฟอนต์หัวเรื่อง: Kanit มีทั้งไทยและอังกฤษ น้ำหนักหนา อ่านง่ายกว่าฟอนต์ละตินล้วน */
const kanit = Kanit({
  weight: ["500", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-display",
  display: "swap",
});

/** ฟอนต์เนื้อความ: IBM Plex Sans Thai ตัวโปร่ง อ่านยาวสบายตา */
const plexThai = IBM_Plex_Sans_Thai({
  weight: ["400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.displayName} — ระบบจองคิวร้านทำเล็บ`,
    template: `%s | ${BRAND.displayName}`,
  },
  description:
    "ระบบจัดการการจองคิวและการให้บริการร้านทำเล็บผ่านเว็บแอพพลิเคชัน จองคิวออนไลน์ เช็กคิวว่างแบบเรียลไทม์ แชตกับร้าน และดูสรุปสถิติการให้บริการ",
};

export const viewport: Viewport = {
  themeColor: "#d81e26",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${kanit.variable} ${plexThai.variable}`}>
      <body className="min-h-dvh antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
