/**
 * ชนิดข้อมูลของแถวในแต่ละตาราง (สะท้อน prisma/schema.prisma 1:1)
 * ใช้ร่วมกันทั้งโหมด PostgreSQL (Prisma) และโหมด DEMO (in-memory)
 */

export type Role = "CUSTOMER" | "OWNER" | "ADMIN";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentKind = "DEPOSIT" | "BALANCE";
export type PaymentMethod = "QR" | "CASH" | "TRANSFER";
export type PaymentStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type DiscountType = "PERCENT" | "AMOUNT";
export type MessageSender = "CUSTOMER" | "SHOP";
export type PointType = "EARN" | "REDEEM" | "ADJUST";

export interface CustomerRow {
  custId: string;
  username: string;
  password: string;
  role: Role;
  name: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface BookingRow {
  bookingId: string;
  bookingDate: Date;
  bookingTime: string;
  durationMin: number;
  custId: string;
  serviceId: string;
  staffId: string | null;
  promotionId: string | null;
  nailImageUrl: string | null;
  note: string | null;
  status: BookingStatus;
  basePrice: number;
  discount: number;
  pointsUsed: number;
  pointsEarned: number;
  totalPrice: number;
  depositDue: number;
  rejectReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingItemRow {
  id: string;
  bookingId: string;
  serviceId: string;
  serviceName: string;
  unitPrice: number;
  durationMin: number;
  sortOrder: number;
  createdAt: Date;
}

export interface ServiceRow {
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  description: string | null;
  category: string;
  durationMin: number;
  extraCharge: number;
  imageUrl: string | null;
  /** รูปเพิ่มเติมของบริการ แสดงในหน้ารายละเอียด */
  gallery: string[];
  isActive: boolean;
  createdAt: Date;
}

export interface StaffRow {
  staffId: string;
  staffName: string;
  type: string;
  category: string;
  workStart: string;
  workEnd: string;
  isActive: boolean;
  createdAt: Date;
}

export interface ReviewRow {
  reviewId: string;
  bookingId: string;
  custId: string;
  reviewText: string;
  rating: number;
  discount: number;
  createdAt: Date;
}

export interface PromotionRow {
  promoId: string;
  title: string;
  description: string | null;
  code: string | null;
  discountType: DiscountType;
  discountValue: number;
  bannerUrl: string | null;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
}

export interface PaymentRow {
  paymentId: string;
  bookingId: string;
  kind: PaymentKind;
  amount: number;
  method: PaymentMethod;
  slipUrl: string | null;
  status: PaymentStatus;
  verifiedBy: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
}

export interface MessageRow {
  messageId: string;
  custId: string;
  bookingId: string | null;
  sender: MessageSender;
  text: string | null;
  imageUrl: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface OtpCodeRow {
  id: string;
  custId: string;
  codeHash: string;
  purpose: string;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface SecurityLogRow {
  id: string;
  custId: string | null;
  username: string | null;
  action: string;
  detail: string | null;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  createdAt: Date;
}

export interface ShopProfileRow {
  id: string;
  shopName: string;
  tagline: string | null;
  openDays: string;
  closedDays: string;
  openTime: string;
  closeTime: string;
  address: string;
  instagram: string | null;
  phone: string | null;
  logoUrl: string | null;
  mapUrl: string | null;
  depositAmount: number;
  promptPayQrUrl: string | null;
  addressNote: string | null;
  lineUrl: string | null;
  depositHours: number;
  bahtPerPoint: number;
  pointValueBaht: number;
}

export interface PointTransactionRow {
  id: string;
  custId: string;
  bookingId: string | null;
  type: PointType;
  points: number;
  note: string | null;
  createdBy: string | null;
  createdAt: Date;
}

/** ชื่อ primary key ของแต่ละตาราง (ใช้โดย generic repository) */
export const PRIMARY_KEY = {
  customer: "custId",
  booking: "bookingId",
  bookingItem: "id",
  service: "serviceId",
  staff: "staffId",
  review: "reviewId",
  promotion: "promoId",
  payment: "paymentId",
  message: "messageId",
  otpCode: "id",
  securityLog: "id",
  pointTransaction: "id",
  shopProfile: "id",
} as const;

export type TableName = keyof typeof PRIMARY_KEY;
