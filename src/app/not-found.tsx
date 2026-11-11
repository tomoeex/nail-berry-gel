import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="nb-card max-w-md p-8 text-center">
        <p className="nb-display text-6xl text-nb-blue">404</p>
        <h1 className="mt-2 text-xl font-semibold">ไม่พบหน้าที่คุณกำลังมองหา</h1>
        <p className="mt-2 text-sm text-nb-muted">
          ลิงก์อาจหมดอายุหรือถูกเปลี่ยนที่อยู่ ลองกลับไปเริ่มต้นที่หน้าแรก
        </p>
        <Link href="/" className="nb-btn nb-btn-red mt-6">
          กลับหน้าหลัก
        </Link>
      </div>
    </main>
  );
}
