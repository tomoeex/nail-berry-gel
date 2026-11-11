import type { Metadata } from "next";
import { formatThaiDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { listSecurityLogs } from "@/server/services/accounts";

export const metadata: Metadata = { title: "บันทึกความปลอดภัย" };

const ACTION_LABEL: Record<string, string> = {
  LOGIN_SUCCESS: "เข้าสู่ระบบสำเร็จ",
  LOGIN_FAILED: "รหัสผ่านไม่ถูกต้อง",
  LOGIN_BLOCKED: "บัญชีถูกระงับ",
  OTP_ISSUED: "ออกรหัส OTP",
  OTP_FAILED: "OTP ไม่ถูกต้อง",
  REGISTER: "สมัครสมาชิกใหม่",
  ROLE_CHANGED: "เปลี่ยนสิทธิ์ผู้ใช้",
  USER_ENABLED: "เปิดใช้งานบัญชี",
  USER_DISABLED: "ระงับบัญชี",
};

export default async function SecurityLogPage() {
  const logs = await listSecurityLogs(200);
  const failures = logs.filter((log) => !log.success).length;

  return (
    <div>
      <h1 className="nb-display text-4xl">บันทึกความปลอดภัย (Security Log)</h1>
      <p className="mb-5 text-sm text-nb-muted">
        ตรวจสอบการเข้าใช้งานที่ผิดปกติ พบรายการที่ไม่สำเร็จ {failures} ครั้งจากทั้งหมด{" "}
        {logs.length} รายการ
      </p>

      {logs.length === 0 ? (
        <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
          ยังไม่มีบันทึก ลองเข้าสู่ระบบหนึ่งครั้งแล้วกลับมาดูอีกที
        </p>
      ) : (
        <div className="nb-table-wrap">
          <table className="nb-table min-w-[44rem]">
            <thead>
              <tr>
                <th scope="col">
                  เวลา
                </th>
                <th scope="col">
                  ผู้ใช้
                </th>
                <th scope="col">
                  เหตุการณ์
                </th>
                <th scope="col">
                  รายละเอียด
                </th>
                <th scope="col">
                  IP
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className={cn("border-t border-nb-border", !log.success && "bg-nb-red/5")}
                >
                  <th scope="row" className="whitespace-nowrap">
                    {formatThaiDateTime(log.createdAt)}
                  </th>
                  <td className="font-mono text-xs">{log.username ?? "-"}</td>
                  <td>
                    <span
                      className={cn(
                        "nb-chip",
                        log.success ? "bg-nb-blue text-white" : "bg-nb-red text-white",
                      )}
                    >
                      <span aria-hidden="true">{log.success ? "✓" : "✕"}</span>
                      {ACTION_LABEL[log.action] ?? log.action}
                    </span>
                  </td>
                  <td className="text-xs">{log.detail ?? "-"}</td>
                  <td className="font-mono text-xs">{log.ip ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
