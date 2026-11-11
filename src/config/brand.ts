/**
 * ศูนย์รวมข้อมูลแบรนด์และไฟล์รูปทั้งหมดของร้าน
 * --------------------------------------------------------------------------
 * โลโก้และรูปผลงานดึงมาจากอินสตาแกรมของร้าน (instagram.com/nail_berry.gel)
 * ถ้าได้ไฟล์ความละเอียดสูงกว่านี้ ให้วางทับไฟล์เดิมในโฟลเดอร์ public
 * แล้วแก้พาธที่ไฟล์นี้ไฟล์เดียว ทุกหน้าจะเปลี่ยนตาม
 */

export const BRAND = {
  name: "nail_berry.gel",
  displayName: "NAIL BERRY",
  tagline: "GLOSS UP YOUR VIBE.",
  description:
    "สตูดิโอทำเล็บคลอง 6 รับทาสีเจล ต่อเล็บ PVC และเพ้นท์ลายตามแบบ อุปกรณ์สะอาดปลอดภัย รับประกันงาน 7 วันเต็ม",
  instagram: "https://www.instagram.com/nail_berry.gel/",
  instagramHandle: "nail_berry.gel",
  logo: "/brand/logo-mark.jpg",
  logoMark: "/brand/logo-mark.jpg",
  promptPayQr: "/brand/promptpay-qr.svg",
  heroImage: "/gallery/hero.jpg",
  ogImage: "/gallery/hero.jpg",
} as const;

/** รูปตัวอย่างงานจริงจากอินสตาแกรมของร้าน */
export interface GalleryItem {
  src: string;
  alt: string;
  /** หมวดหมู่สำหรับกรองในหน้าผลงาน */
  tag: string;
}

export const GALLERY: GalleryItem[] = [
  {
    src: "/gallery/work-01.jpg",
    alt: "เล็บเจลโทนขาวมุกทรงอัลมอนด์ ติดโบว์ปั้นและเพชร",
    tag: "ติดอะไหล่ / งานปั้น",
  },
  {
    src: "/gallery/work-02.jpg",
    alt: "เล็บเจลไล่โทนชมพูขาว แต่งลายลูกไม้และโบว์",
    tag: "ไล่สี Ombre",
  },
  {
    src: "/gallery/work-03.jpg",
    alt: "เล็บเจลสีชมพูอ่อน เพ้นท์ดอกไม้สีขาวและกลิตเตอร์",
    tag: "เพ้นท์ลาย",
  },
  {
    src: "/gallery/work-04.jpg",
    alt: "เล็บเจลลายเชอร์รี่และจุดแดง แต่งโบว์ปั้นสีขาว",
    tag: "เพ้นท์ลาย",
  },
  {
    src: "/gallery/work-05.jpg",
    alt: "เล็บเจลโทนพาสเทลหลากสี เพ้นท์การ์ตูนและติดอะไหล่",
    tag: "เพ้นท์ลาย",
  },
  {
    src: "/gallery/work-06.jpg",
    alt: "เล็บเจลเฟรนช์ปลายกลิตเตอร์ ตัดด้วยโครเมียมสีทอง",
    tag: "เฟรนช์ปลาย",
  },
  {
    src: "/gallery/work-07.jpg",
    alt: "เล็บเจลโทนแดงขาว ลายสก็อตและดาว ทรงสี่เหลี่ยมสั้น",
    tag: "เพ้นท์ลาย",
  },
  {
    src: "/gallery/work-08.jpg",
    alt: "เล็บเจลเอฟเฟกต์ออโรร่าโทนชมพูมุก ติดดอกไม้ปั้น",
    tag: "ติดอะไหล่ / งานปั้น",
  },
  {
    src: "/gallery/work-09.jpg",
    alt: "ต่อเล็บทรงสติเลตโต้ไล่สีชมพูขาว ติดอะไหล่ไม้กางเขน",
    tag: "ต่อเล็บ",
  },
];

/** โปสเตอร์จากอินสตาแกรม ใช้แสดงคู่กับข้อมูลในระบบ */
export const SHOP_POSTERS = {
  priceList: {
    src: "/promotions/price-list.jpg",
    alt: "ตารางราคาบริการฉบับเต็มของร้าน nail_berry.gel",
  },
  monthly: {
    src: "/promotions/monthly.jpg",
    alt: "โปสเตอร์โปรโมชันประจำเดือนของร้าน",
  },
  installment: {
    src: "/promotions/spaylater.jpg",
    alt: "โปสเตอร์บริการผ่อนชำระผ่าน SPayLater",
  },
} as const;

/** ช่วงเวลาให้บริการตามหน้า Booking ในเล่มนำเสนอ */
export const SLOT_BUCKETS = [
  { key: "MORNING", label: "MORNING", labelTh: "ช่วงเช้า", from: "00:00", to: "11:59" },
  { key: "AFTERNOON", label: "AFTERNOON", labelTh: "ช่วงบ่าย", from: "12:00", to: "14:59" },
  { key: "LATE", label: "LATE", labelTh: "ช่วงเย็น", from: "15:00", to: "23:59" },
] as const;

export type SlotBucketKey = (typeof SLOT_BUCKETS)[number]["key"];
