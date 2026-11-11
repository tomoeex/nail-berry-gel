import { PrismaClient } from "@prisma/client";
import {
  bookingItemsSeed,
  bookingsSeed,
  customersSeed,
  messagesSeed,
  paymentsSeed,
  pointsSeed,
  promotionsSeed,
  reviewsSeed,
  servicesSeed,
  shopProfileSeed,
  staffSeed,
} from "../src/server/db/seed-data";

/**
 * เติมข้อมูลตั้งต้นลง PostgreSQL
 * ใช้: npm run db:push && npm run db:seed
 */
const prisma = new PrismaClient();

async function main() {
  console.log("กำลังเติมข้อมูลตั้งต้น...");

  await prisma.shopProfile.upsert({
    where: { id: shopProfileSeed.id },
    update: shopProfileSeed,
    create: shopProfileSeed,
  });

  for (const service of servicesSeed) {
    await prisma.service.upsert({
      where: { serviceId: service.serviceId },
      update: service,
      create: service,
    });
  }

  for (const staff of staffSeed) {
    await prisma.staff.upsert({
      where: { staffId: staff.staffId },
      update: staff,
      create: staff,
    });
  }

  for (const customer of customersSeed) {
    await prisma.customer.upsert({
      where: { custId: customer.custId },
      update: customer,
      create: customer,
    });
  }

  for (const promotion of promotionsSeed) {
    await prisma.promotion.upsert({
      where: { promoId: promotion.promoId },
      update: promotion,
      create: promotion,
    });
  }

  for (const booking of bookingsSeed) {
    await prisma.booking.upsert({
      where: { bookingId: booking.bookingId },
      update: booking,
      create: booking,
    });
  }

  for (const item of bookingItemsSeed) {
    await prisma.bookingItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  for (const payment of paymentsSeed) {
    await prisma.payment.upsert({
      where: { paymentId: payment.paymentId },
      update: payment,
      create: payment,
    });
  }

  for (const review of reviewsSeed) {
    await prisma.review.upsert({
      where: { reviewId: review.reviewId },
      update: review,
      create: review,
    });
  }

  for (const message of messagesSeed) {
    await prisma.message.upsert({
      where: { messageId: message.messageId },
      update: message,
      create: message,
    });
  }

  for (const point of pointsSeed) {
    await prisma.pointTransaction.upsert({
      where: { id: point.id },
      update: point,
      create: point,
    });
  }

  console.log("เติมข้อมูลตั้งต้นเรียบร้อย");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
