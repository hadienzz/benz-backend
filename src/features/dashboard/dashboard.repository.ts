import {
  BookingStatus,
  OfferStatus,
  Prisma,
  RedemptionStatus,
} from "@prisma/client";

import prisma from "../../database/prisma";

const recentBookingSelect = {
  id: true,
  booking_code: true,
  status: true,
  vehicle_model: true,
  plate_number: true,
  created_at: true,
  updated_at: true,
  user: {
    select: {
      id: true,
      email: true,
      phone: true,
      full_name: true,
    },
  },
  branch: {
    select: {
      id: true,
      name: true,
      city: true,
    },
  },
  slot: {
    select: {
      id: true,
      slot_date: true,
      start_time: true,
      end_time: true,
      status: true,
    },
  },
} satisfies Prisma.BookingSelect;

const recentTransactionSelect = {
  id: true,
  transaction_code: true,
  user_id: true,
  branch_id: true,
  booking_id: true,
  service_amount: true,
  part_amount: true,
  total_amount: true,
  points_awarded: true,
  transacted_at: true,
  created_at: true,
  updated_at: true,
  user: {
    select: {
      id: true,
      email: true,
      phone: true,
      full_name: true,
    },
  },
  branch: {
    select: {
      id: true,
      name: true,
      city: true,
    },
  },
  booking: {
    select: {
      id: true,
      booking_code: true,
      status: true,
    },
  },
} satisfies Prisma.ServiceTransactionSelect;

const getBookingSummaryCounts = async () => {
  const [
    total,
    pending,
    confirmed,
    completed,
    cancelled,
    rescheduled,
    noShow,
  ] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { status: BookingStatus.pending } }),
    prisma.booking.count({ where: { status: BookingStatus.confirmed } }),
    prisma.booking.count({ where: { status: BookingStatus.completed } }),
    prisma.booking.count({ where: { status: BookingStatus.cancelled } }),
    prisma.booking.count({ where: { status: BookingStatus.rescheduled } }),
    prisma.booking.count({ where: { status: BookingStatus.no_show } }),
  ]);

  return {
    total,
    pending,
    confirmed,
    completed,
    cancelled,
    rescheduled,
    no_show: noShow,
  };
};

const getMemberSummaryCounts = async () => {
  const [total, active, inactive, suspended, tiers] = await Promise.all([
    prisma.member.count(),
    prisma.member.count({ where: { status: "active" } }),
    prisma.member.count({ where: { status: "inactive" } }),
    prisma.member.count({ where: { status: "suspended" } }),
    prisma.tier.findMany({
      select: {
        id: true,
        title: true,
        minimum_points: true,
        _count: {
          select: {
            members: true,
          },
        },
      },
      orderBy: {
        minimum_points: "asc",
      },
    }),
  ]);

  return {
    total,
    active,
    inactive,
    suspended,
    tiers,
  };
};

const getPointsSummary = async () => {
  const [balanceAggregate, transactionAggregate, transactionCount] =
    await Promise.all([
      prisma.pointBalance.aggregate({
        _sum: {
          balance: true,
          lifetime_earned: true,
          lifetime_spent: true,
        },
      }),
      prisma.pointTransaction.aggregate({
        _sum: {
          amount: true,
        },
      }),
      prisma.pointTransaction.count(),
    ]);

  return {
    total_balance: balanceAggregate._sum.balance ?? 0,
    lifetime_earned: balanceAggregate._sum.lifetime_earned ?? 0,
    lifetime_spent: balanceAggregate._sum.lifetime_spent ?? 0,
    net_transaction_amount: transactionAggregate._sum.amount ?? 0,
    total_transactions: transactionCount,
  };
};

const getRewardRedemptionSummary = async () => {
  const [total, pending, issued, used, expired, cancelled] = await Promise.all([
    prisma.rewardRedemption.count(),
    prisma.rewardRedemption.count({ where: { status: RedemptionStatus.pending } }),
    prisma.rewardRedemption.count({ where: { status: RedemptionStatus.issued } }),
    prisma.rewardRedemption.count({ where: { status: RedemptionStatus.used } }),
    prisma.rewardRedemption.count({ where: { status: RedemptionStatus.expired } }),
    prisma.rewardRedemption.count({
      where: { status: RedemptionStatus.cancelled },
    }),
  ]);

  return {
    total,
    pending,
    issued,
    used,
    expired,
    cancelled,
  };
};

const getActiveOffersCount = async (now: Date) => {
  return prisma.offer.count({
    where: {
      status: OfferStatus.active,
      start_at: {
        lte: now,
      },
      OR: [{ end_at: null }, { end_at: { gte: now } }],
    },
  });
};

const getRecentBookings = async (limit: number) => {
  return prisma.booking.findMany({
    select: recentBookingSelect,
    orderBy: [{ created_at: "desc" }, { booking_code: "desc" }],
    take: limit,
  });
};

const getRecentTransactions = async (limit: number) => {
  return prisma.serviceTransaction.findMany({
    select: recentTransactionSelect,
    orderBy: [{ transacted_at: "desc" }, { created_at: "desc" }],
    take: limit,
  });
};

export const dashboardRepository = {
  getBookingSummaryCounts,
  getMemberSummaryCounts,
  getPointsSummary,
  getRewardRedemptionSummary,
  getActiveOffersCount,
  getRecentBookings,
  getRecentTransactions,
};
