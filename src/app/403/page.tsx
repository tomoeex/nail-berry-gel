import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="nb-card max-w-md p-8 text-center">
        <p className="nb-display text-6xl text-nb-red">403</p>
        <h1 className="mt-2 text-xl font-semibold">ไม่มีสิทธิ์เข้าถึงหน้านี้</h1>
        <p className="mt-2 text-sm text-nb-muted">
          บัญชีของคุณไม่ได้รับสิทธิ์สำหรับส่วนนี้ของระบบ
          หากคิดว่าเป็นความผิดพลาดกรุณาติดต่อผู้ดูแลระบบ
        </p>
        <Link href="/" className="nb-btn nb-btn-red mt-6">
          กลับหน้าหลัก
        </Link>
      </div>
    </main>
  );
}
