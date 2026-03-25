import { formatDateOnly, formatTimeOnly } from "../../utils/date.util";
import { dashboardRepository } from "./dashboard.repository";

type RecentBookingRecord = Awaited<
  ReturnType<typeof dashboardRepository.getRecentBookings>
>[number];
type RecentTransactionRecord = Awaited<
  ReturnType<typeof dashboardRepository.getRecentTransactions>
>[number];

const mapRecentBooking = (booking: RecentBookingRecord) => ({
  id: booking.id,
  booking_code: booking.booking_code,
  status: booking.status,
  vehicle_model: booking.vehicle_model,
  plate_number: booking.plate_number,
  created_at: booking.created_at,
  updated_at: booking.updated_at,
  user: booking.user,
  branch: booking.branch,
  slot: {
    id: booking.slot.id,
    slot_date: formatDateOnly(booking.slot.slot_date),
    start_time: formatTimeOnly(booking.slot.start_time),
    end_time: formatTimeOnly(booking.slot.end_time),
    status: booking.slot.status,
  },
});

const mapRecentTransaction = (transaction: RecentTransactionRecord) => ({
  id: transaction.id,
  transaction_code: transaction.transaction_code,
  user_id: transaction.user_id,
  branch_id: transaction.branch_id,
  booking_id: transaction.booking_id,
  service_amount: Number(transaction.service_amount),
  part_amount: Number(transaction.part_amount),
  total_amount: Number(transaction.total_amount),
  points_awarded: transaction.points_awarded,
  transacted_at: transaction.transacted_at,
  created_at: transaction.created_at,
  updated_at: transaction.updated_at,
  user: transaction.user,
  branch: transaction.branch,
  booking: transaction.booking,
});

const getDashboardSummary = async (recentLimit: number) => {
  const now = new Date();
  const [
    bookingSummary,
    memberSummary,
    pointsSummary,
    rewardRedemptionSummary,
    activeOffersCount,
    recentBookings,
    recentTransactions,
  ] = await Promise.all([
    dashboardRepository.getBookingSummaryCounts(),
    dashboardRepository.getMemberSummaryCounts(),
    dashboardRepository.getPointsSummary(),
    dashboardRepository.getRewardRedemptionSummary(),
    dashboardRepository.getActiveOffersCount(now),
    dashboardRepository.getRecentBookings(recentLimit),
    dashboardRepository.getRecentTransactions(recentLimit),
  ]);

  return {
    booking_summary: bookingSummary,
    member_summary: {
      total: memberSummary.total,
      active: memberSummary.active,
      inactive: memberSummary.inactive,
      suspended: memberSummary.suspended,
      tiers: memberSummary.tiers.map((tier) => ({
        id: tier.id,
        title: tier.title,
        minimum_points: tier.minimum_points,
        total_members: tier._count.members,
      })),
    },
    points_summary: pointsSummary,
    reward_redemption_summary: rewardRedemptionSummary,
    active_offers_count: activeOffersCount,
    recent_bookings: recentBookings.map((booking) => mapRecentBooking(booking)),
    recent_transactions: recentTransactions.map((transaction) =>
      mapRecentTransaction(transaction),
    ),
  };
};

export const dashboardService = {
  getDashboardSummary,
};
