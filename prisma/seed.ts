import "dotenv/config";
import bcrypt from "bcrypt";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run seed.");
}

const pool = new Pool({ connectionString: databaseUrl });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const dateFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const seedDate = new Date("2026-03-01T09:00:00.000Z");

async function clearDatabase() {
  await prisma.referralUsage.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.rewardRedemption.deleteMany();
  await prisma.pointTransaction.deleteMany();
  await prisma.pointVoucher.deleteMany();
  await prisma.serviceTransaction.deleteMany();
  await prisma.bookingReschedule.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.bookingSlot.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.reward.deleteMany();
  await prisma.event.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.pointBalance.deleteMany();
  await prisma.tierHistory.deleteMany();
  await prisma.member.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.dealerBranch.deleteMany();
  await prisma.notificationCategory.deleteMany();
  await prisma.tier.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  await clearDatabase();

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const bronzeTier = await prisma.tier.create({
    data: {
      title: "Bronze",
      description: "Entry level membership",
      minimum_points: 0,
    },
  });

  const silverTier = await prisma.tier.create({
    data: {
      title: "Silver",
      description: "Mid tier membership",
      minimum_points: 500,
    },
  });

  const goldTier = await prisma.tier.create({
    data: {
      title: "Gold",
      description: "Top tier membership",
      minimum_points: 1500,
    },
  });

  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: "andi@example.com",
        phone: "+628111111111",
        password_hash: passwordHash,
        full_name: "Andi Pratama",
      },
    }),
    prisma.user.create({
      data: {
        email: "budi@example.com",
        phone: "+628122222222",
        password_hash: passwordHash,
        full_name: "Budi Santoso",
      },
    }),
    prisma.user.create({
      data: {
        email: "citra@example.com",
        phone: "+628133333333",
        password_hash: passwordHash,
        full_name: "Citra Lestari",
      },
    }),
    prisma.user.create({
      data: {
        email: "dewi@example.com",
        phone: "+628144444444",
        password_hash: passwordHash,
        full_name: "Dewi Maharani",
      },
    }),
  ]);

  await prisma.refreshToken.createMany({
    data: users.map((user, index) => ({
      user_id: user.id,
      token: `refresh-token-${index + 1}`,
      expires_at: dateFromNow(30),
    })),
  });

  await prisma.verification.createMany({
    data: [
      {
        user_id: users[0].id,
        type: "register",
        target: users[0].email,
        code: "111111",
        status: "used",
        expires_at: dateFromNow(-10),
        used_at: dateFromNow(-11),
      },
      {
        user_id: users[1].id,
        type: "login",
        target: users[1].phone,
        code: "222222",
        status: "pending",
        expires_at: dateFromNow(2),
      },
      {
        user_id: users[2].id,
        type: "reset_password",
        target: users[2].email,
        code: "333333",
        status: "expired",
        expires_at: dateFromNow(-1),
      },
      {
        user_id: users[3].id,
        type: "phone_verify",
        target: users[3].phone,
        code: "444444",
        status: "used",
        expires_at: dateFromNow(-5),
        used_at: dateFromNow(-6),
      },
    ],
  });

  await prisma.member.createMany({
    data: [
      {
        user_id: users[0].id,
        tier_id: bronzeTier.id,
        membership_no: "MBR-0001",
        card_qr_token: "qr-mbr-0001",
        status: "active",
        joined_at: seedDate,
      },
      {
        user_id: users[1].id,
        tier_id: silverTier.id,
        membership_no: "MBR-0002",
        card_qr_token: "qr-mbr-0002",
        status: "active",
        joined_at: seedDate,
      },
      {
        user_id: users[2].id,
        tier_id: goldTier.id,
        membership_no: "MBR-0003",
        card_qr_token: "qr-mbr-0003",
        status: "suspended",
        joined_at: seedDate,
      },
      {
        user_id: users[3].id,
        tier_id: bronzeTier.id,
        membership_no: "MBR-0004",
        card_qr_token: "qr-mbr-0004",
        status: "inactive",
        joined_at: seedDate,
      },
    ],
  });

  await prisma.tierHistory.createMany({
    data: [
      {
        user_id: users[1].id,
        previous_tier_id: bronzeTier.id,
        new_tier_id: silverTier.id,
        upgraded_at: dateFromNow(-30),
        notes: "Reached 600 points",
      },
      {
        user_id: users[2].id,
        previous_tier_id: silverTier.id,
        new_tier_id: goldTier.id,
        upgraded_at: dateFromNow(-60),
        notes: "Reached 1700 points",
      },
    ],
  });

  const jakartaBranch = await prisma.dealerBranch.create({
    data: {
      name: "Mercedes-Benz Jakarta",
      address: "Jl. Sudirman No. 12",
      city: "Jakarta",
      phone: "+6221000001",
      latitude: "-6.2146200",
      longitude: "106.8451300",
      is_active: true,
    },
  });

  const bandungBranch = await prisma.dealerBranch.create({
    data: {
      name: "Mercedes-Benz Bandung",
      address: "Jl. Asia Afrika No. 20",
      city: "Bandung",
      phone: "+6222000002",
      latitude: "-6.9174640",
      longitude: "107.6191250",
      is_active: true,
    },
  });

  const surabayaBranch = await prisma.dealerBranch.create({
    data: {
      name: "Mercedes-Benz Surabaya",
      address: "Jl. Pemuda No. 55",
      city: "Surabaya",
      phone: "+6231000003",
      latitude: "-7.2574720",
      longitude: "112.7520900",
      is_active: false,
    },
  });

  const slot1 = await prisma.bookingSlot.create({
    data: {
      branch_id: jakartaBranch.id,
      slot_date: new Date("2026-04-01"),
      start_time: new Date("1970-01-01T08:00:00.000Z"),
      end_time: new Date("1970-01-01T09:30:00.000Z"),
      quota: 4,
      booked_count: 2,
      status: "available",
    },
  });

  const slot2 = await prisma.bookingSlot.create({
    data: {
      branch_id: jakartaBranch.id,
      slot_date: new Date("2026-04-01"),
      start_time: new Date("1970-01-01T10:00:00.000Z"),
      end_time: new Date("1970-01-01T11:30:00.000Z"),
      quota: 2,
      booked_count: 2,
      status: "full",
    },
  });

  const slot3 = await prisma.bookingSlot.create({
    data: {
      branch_id: bandungBranch.id,
      slot_date: new Date("2026-04-02"),
      start_time: new Date("1970-01-01T13:00:00.000Z"),
      end_time: new Date("1970-01-01T14:00:00.000Z"),
      quota: 3,
      booked_count: 1,
      status: "available",
    },
  });

  const slot4 = await prisma.bookingSlot.create({
    data: {
      branch_id: surabayaBranch.id,
      slot_date: new Date("2026-04-03"),
      start_time: new Date("1970-01-01T09:00:00.000Z"),
      end_time: new Date("1970-01-01T10:30:00.000Z"),
      quota: 5,
      booked_count: 0,
      status: "closed",
    },
  });

  const booking1 = await prisma.booking.create({
    data: {
      user_id: users[0].id,
      branch_id: jakartaBranch.id,
      slot_id: slot1.id,
      booking_code: "BK-1001",
      status: "confirmed",
      vehicle_model: "C200",
      plate_number: "B 1234 CD",
      notes: "Regular maintenance",
      confirmed_at: dateFromNow(-3),
    },
  });

  const booking2 = await prisma.booking.create({
    data: {
      user_id: users[1].id,
      branch_id: jakartaBranch.id,
      slot_id: slot2.id,
      booking_code: "BK-1002",
      status: "completed",
      vehicle_model: "GLA 200",
      plate_number: "B 5678 EF",
      notes: "Oil change",
      confirmed_at: dateFromNow(-12),
      completed_at: dateFromNow(-11),
    },
  });

  const booking3 = await prisma.booking.create({
    data: {
      user_id: users[2].id,
      branch_id: bandungBranch.id,
      slot_id: slot3.id,
      booking_code: "BK-1003",
      status: "rescheduled",
      vehicle_model: "E300",
      plate_number: "D 3344 GH",
      notes: "Brake inspection",
      confirmed_at: dateFromNow(-1),
    },
  });

  await prisma.booking.create({
    data: {
      user_id: users[3].id,
      branch_id: surabayaBranch.id,
      slot_id: slot4.id,
      booking_code: "BK-1004",
      status: "cancelled",
      vehicle_model: "A200",
      plate_number: "L 7788 IJ",
      notes: "Cancelled by user",
      cancelled_at: dateFromNow(-2),
    },
  });

  await prisma.bookingReschedule.create({
    data: {
      booking_id: booking3.id,
      old_slot_id: slot3.id,
      new_slot_id: slot1.id,
      reason: "Customer requested earlier slot",
    },
  });

  await prisma.serviceTransaction.createMany({
    data: [
      {
        user_id: users[0].id,
        branch_id: jakartaBranch.id,
        booking_id: booking1.id,
        transaction_code: "TRX-0001",
        service_amount: "1500000.00",
        part_amount: "500000.00",
        total_amount: "2000000.00",
        points_awarded: 200,
        transacted_at: dateFromNow(-2),
      },
      {
        user_id: users[1].id,
        branch_id: jakartaBranch.id,
        booking_id: booking2.id,
        transaction_code: "TRX-0002",
        service_amount: "1000000.00",
        part_amount: "250000.00",
        total_amount: "1250000.00",
        points_awarded: 125,
        transacted_at: dateFromNow(-10),
      },
      {
        user_id: users[2].id,
        branch_id: bandungBranch.id,
        transaction_code: "TRX-0003",
        service_amount: "2200000.00",
        part_amount: "850000.00",
        total_amount: "3050000.00",
        points_awarded: 305,
        transacted_at: dateFromNow(-5),
      },
    ],
  });

  await prisma.pointBalance.createMany({
    data: [
      {
        user_id: users[0].id,
        balance: 350,
        lifetime_earned: 500,
        lifetime_spent: 150,
      },
      {
        user_id: users[1].id,
        balance: 700,
        lifetime_earned: 900,
        lifetime_spent: 200,
      },
      {
        user_id: users[2].id,
        balance: 1600,
        lifetime_earned: 2000,
        lifetime_spent: 400,
      },
      {
        user_id: users[3].id,
        balance: 50,
        lifetime_earned: 120,
        lifetime_spent: 70,
      },
    ],
  });

  await prisma.pointTransaction.createMany({
    data: [
      {
        user_id: users[0].id,
        source_type: "service_transaction",
        amount: 200,
        description: "Points from TRX-0001",
      },
      {
        user_id: users[1].id,
        source_type: "service_transaction",
        amount: 125,
        description: "Points from TRX-0002",
      },
      {
        user_id: users[2].id,
        source_type: "service_transaction",
        amount: 305,
        description: "Points from TRX-0003",
      },
      {
        user_id: users[0].id,
        source_type: "manual_adjustment",
        amount: 50,
        description: "Welcome bonus",
      },
      {
        user_id: users[3].id,
        source_type: "referral",
        amount: 70,
        description: "Referral reward",
      },
    ],
  });

  await prisma.pointVoucher.createMany({
    data: [
      {
        title: "Welcome Scan Voucher",
        code: "PV-001",
        points_amount: 100,
        status: "used",
        starts_at: dateFromNow(-20),
        expires_at: dateFromNow(40),
        scanned_by_user_id: users[0].id,
        scanned_at: dateFromNow(-15),
      },
      {
        title: "Weekend Promo Voucher",
        code: "PV-002",
        points_amount: 150,
        status: "active",
        starts_at: dateFromNow(-5),
        expires_at: dateFromNow(15),
      },
      {
        title: "Expired Promo Voucher",
        code: "PV-003",
        points_amount: 200,
        status: "expired",
        starts_at: dateFromNow(-40),
        expires_at: dateFromNow(-2),
      },
    ],
  });

  const rewardService = await prisma.reward.create({
    data: {
      title: "Free Car Wash",
      description: "Car wash package at all active branches",
      points_cost: 300,
      stock: 50,
      status: "active",
      start_at: dateFromNow(-10),
      end_at: dateFromNow(90),
    },
  });

  const rewardMerch = await prisma.reward.create({
    data: {
      title: "Mercedes Tumbler",
      description: "Limited merchandise tumbler",
      points_cost: 500,
      stock: 20,
      status: "inactive",
      start_at: dateFromNow(-30),
      end_at: dateFromNow(10),
    },
  });

  await prisma.rewardRedemption.createMany({
    data: [
      {
        user_id: users[0].id,
        reward_id: rewardService.id,
        redemption_code: "RED-001",
        points_spent: 300,
        status: "issued",
        issued_at: dateFromNow(-1),
        expires_at: dateFromNow(14),
      },
      {
        user_id: users[1].id,
        reward_id: rewardMerch.id,
        redemption_code: "RED-002",
        points_spent: 500,
        status: "cancelled",
      },
      {
        user_id: users[2].id,
        reward_id: rewardService.id,
        redemption_code: "RED-003",
        points_spent: 300,
        status: "used",
        issued_at: dateFromNow(-9),
        used_at: dateFromNow(-6),
        expires_at: dateFromNow(5),
      },
    ],
  });

  await prisma.offer.createMany({
    data: [
      {
        title: "Diskon Service 10%",
        description: "Potongan 10% untuk jasa service rutin",
        terms: "Berlaku weekday, maksimal 1x per member",
        min_tier_id: bronzeTier.id,
        branch_id: jakartaBranch.id,
        start_at: dateFromNow(-7),
        end_at: dateFromNow(21),
        status: "active",
      },
      {
        title: "Exclusive Gold Lounge Access",
        description: "Akses lounge VIP untuk member Gold",
        terms: "Tunjukkan kartu member di cabang terdaftar",
        min_tier_id: goldTier.id,
        branch_id: bandungBranch.id,
        start_at: dateFromNow(-3),
        end_at: dateFromNow(30),
        status: "active",
      },
      {
        title: "Promo Oli Lama",
        description: "Promo historis yang sudah tidak aktif",
        terms: "Tidak berlaku",
        start_at: dateFromNow(-90),
        end_at: dateFromNow(-30),
        status: "expired",
      },
    ],
  });

  const event1 = await prisma.event.create({
    data: {
      title: "Mercedes Owners Gathering",
      description: "Community meetup and product showcase",
      branch_id: jakartaBranch.id,
      min_tier_id: silverTier.id,
      start_at: dateFromNow(5),
      end_at: dateFromNow(5),
      quota: 100,
    },
  });

  const event2 = await prisma.event.create({
    data: {
      title: "Track Day Experience",
      description: "Exclusive driving experience",
      branch_id: bandungBranch.id,
      min_tier_id: goldTier.id,
      start_at: dateFromNow(12),
      end_at: dateFromNow(12),
      quota: 30,
    },
  });

  await prisma.eventRegistration.createMany({
    data: [
      {
        event_id: event1.id,
        user_id: users[1].id,
        status: "registered",
        registered_at: dateFromNow(-1),
      },
      {
        event_id: event1.id,
        user_id: users[2].id,
        status: "attended",
        registered_at: dateFromNow(-3),
      },
      {
        event_id: event2.id,
        user_id: users[2].id,
        status: "cancelled",
        registered_at: dateFromNow(-2),
      },
    ],
  });

  const systemCategory = await prisma.notificationCategory.create({
    data: { name: "System" },
  });
  const bookingCategory = await prisma.notificationCategory.create({
    data: { name: "Booking" },
  });
  const pointsCategory = await prisma.notificationCategory.create({
    data: { name: "Points" },
  });

  await prisma.notification.createMany({
    data: [
      {
        user_id: users[0].id,
        category_id: bookingCategory.id,
        type: "booking",
        title: "Booking Dikonfirmasi",
        description: "Booking BK-1001 sudah dikonfirmasi.",
        payload: {
          bookingCode: "BK-1001",
          branch: jakartaBranch.name,
        },
        is_read: false,
      },
      {
        user_id: users[1].id,
        category_id: pointsCategory.id,
        type: "points",
        title: "Poin Bertambah",
        description: "Anda mendapatkan 125 poin dari service terakhir.",
        payload: {
          transactionCode: "TRX-0002",
          points: 125,
        },
        is_read: true,
        read_at: dateFromNow(-9),
      },
      {
        category_id: systemCategory.id,
        type: "system",
        title: "Maintenance System",
        description: "Aplikasi akan maintenance pada hari Minggu pukul 01:00.",
        payload: {
          impact: "minor",
        },
        is_read: false,
      },
    ],
  });

  const referral1 = await prisma.referral.create({
    data: {
      user_id: users[0].id,
      referral_code: "ANDI2026",
      usage_count: 0,
      is_active: true,
    },
  });

  const referral2 = await prisma.referral.create({
    data: {
      user_id: users[1].id,
      referral_code: "BUDI2026",
      usage_count: 0,
      is_active: true,
    },
  });

  await prisma.referralUsage.createMany({
    data: [
      {
        referral_id: referral1.id,
        used_by_user_id: users[2].id,
        status: "qualified",
        qualified_at: dateFromNow(-4),
        rewarded_at: dateFromNow(-3),
      },
      {
        referral_id: referral2.id,
        used_by_user_id: users[3].id,
        status: "pending",
      },
    ],
  });

  await prisma.referral.update({
    where: { id: referral1.id },
    data: { usage_count: 1 },
  });

  await prisma.referral.update({
    where: { id: referral2.id },
    data: { usage_count: 1 },
  });

  const result = await Promise.all([
    prisma.user.count(),
    prisma.tier.count(),
    prisma.dealerBranch.count(),
    prisma.offer.count(),
    prisma.event.count(),
    prisma.notification.count(),
  ]);

  console.log("✅ Dummy seed completed");
  console.log({
    users: result[0],
    tiers: result[1],
    branches: result[2],
    offers: result[3],
    events: result[4],
    notifications: result[5],
  });
}

main()
  .catch((error) => {
    console.error("❌ Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
