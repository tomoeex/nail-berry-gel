import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { OtpForm } from "@/components/auth/otp-form";
import { getCustomer } from "@/server/services/accounts";

export const metadata: Metadata = { title: "ยืนยันรหัส OTP" };

function maskPhone(phone: string | null): string | undefined {
  if (!phone || phone.length < 4) return undefined;
  return `เบอร์ ${phone.slice(0, 3)}-xxx-${phone.slice(-3)}`;
}

export default async function OtpPage() {
  const jar = await cookies();
  const custId = jar.get("nb_pending_login")?.value;
  if (!custId) redirect("/login");

  const customer = await getCustomer(custId);
  if (!customer) redirect("/login");

  return (
    <OtpForm devCode={jar.get("nb_dev_otp")?.value} maskedTarget={maskPhone(customer.phone)} />
  );
}
