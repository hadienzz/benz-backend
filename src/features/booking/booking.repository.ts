import { BookingStatus, Prisma } from "@prisma/client";

import prisma from "../../database/prisma";

type BookingRepositoryClient = Pick<typeof prisma, "booking" | "bookingReschedule">;

type CreateBookingRecordInput = {
  user_id: string;
  branch_id: string;
  slot_id: string;
  booking_code: string;
  status?: BookingStatus;
  vehicle_model?: string | null;
  plate_number?: string | null;
  notes?: string | null;
  confirmed_at?: Date | null;
  cancelled_at?: Date | null;
  completed_at?: Date | null;
};

type UpdateBookingRecordInput = Partial<CreateBookingRecordInput>;

type CreateBookingRescheduleRecordInput = {
  booking_id: string;
  old_slot_id: string;
  new_slot_id: string;
  reason?: string | null;
};

type AdminBookingFilterInput = {
  status?: BookingStatus;
  branch_id?: string;
  user_id?: string;
  booking_code?: string;
  slot_date_from?: Date;
  slot_date_to?: Date;
};

const userSummarySelect = {
  id: true,
  email: true,
  phone: true,
  full_name: true,
} satisfies Prisma.UserSelect;

const branchSummarySelect = {
  id: true,
  name: true,
  address: true,
  city: true,
  phone: true,
  is_active: true,
} satisfies Prisma.DealerBranchSelect;

const slotSummarySelect = {
  id: true,
  branch_id: true,
  slot_date: true,
  start_time: true,
  end_time: true,
  quota: true,
  booked_count: true,
  status: true,
} satisfies Prisma.BookingSlotSelect;

const bookingListSelect = {
  id: true,
  user_id: true,
  branch_id: true,
  slot_id: true,
  booking_code: true,
  status: true,
  vehicle_model: true,
  plate_number: true,
  notes: true,
  confirmed_at: true,
  cancelled_at: true,
  completed_at: true,
  created_at: true,
  updated_at: true,
  user: {
    select: userSummarySelect,
  },
  branch: {
    select: branchSummarySelect,
  },
  slot: {
    select: slotSummarySelect,
  },
} satisfies Prisma.BookingSelect;

const bookingDetailSelect = {
  ...bookingListSelect,
  booking_reschedules: {
    orderBy: {
      created_at: "desc",
    },
    select: {
      id: true,
      reason: true,
      created_at: true,
      updated_at: true,
      old_slot: {
        select: slotSummarySelect,
      },
      new_slot: {
        select: slotSummarySelect,
      },
    },
  },
} satisfies Prisma.BookingSelect;

const buildAdminBookingWhereInput = (
  filters: AdminBookingFilterInput,
): Prisma.BookingWhereInput => {
  const slotDateFilter: Prisma.DateTimeFilter = {};

  if (filters.slot_date_from) {
    slotDateFilter.gte = filters.slot_date_from;
  }

  if (filters.slot_date_to) {
    slotDateFilter.lte = filters.slot_date_to;
  }

  return {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.branch_id ? { branch_id: filters.branch_id } : {}),
    ...(filters.user_id ? { user_id: filters.user_id } : {}),
    ...(filters.booking_code
      ? {
          booking_code: {
            contains: filters.booking_code,
            mode: "insensitive",
          },
        }
      : {}),
    ...(Object.keys(slotDateFilter).length > 0
      ? {
          slot: {
            slot_date: slotDateFilter,
          },
        }
      : {}),
  };
};

const findBookingById = async (
  bookingId: string,
  db: BookingRepositoryClient = prisma,
) => {
  return db.booking.findUnique({
    where: { id: bookingId },
    select: bookingDetailSelect,
  });
};

const findUserBookingById = async (
  userId: string,
  bookingId: string,
  db: BookingRepositoryClient = prisma,
) => {
  return db.booking.findFirst({
    where: {
      id: bookingId,
      user_id: userId,
    },
    select: bookingDetailSelect,
  });
};

const listUserBookings = async (userId: string) => {
  return prisma.booking.findMany({
    where: {
      user_id: userId,
    },
    select: bookingListSelect,
    orderBy: [{ created_at: "desc" }, { booking_code: "desc" }],
  });
};

const findActiveUserBookingForSlot = async (
  userId: string,
  slotId: string,
  db: BookingRepositoryClient = prisma,
) => {
  return db.booking.findFirst({
    where: {
      user_id: userId,
      slot_id: slotId,
      status: {
        notIn: [
          BookingStatus.cancelled,
          BookingStatus.completed,
          BookingStatus.no_show,
        ],
      },
    },
    select: {
      id: true,
    },
  });
};

const createBooking = async (
  data: CreateBookingRecordInput,
  db: BookingRepositoryClient = prisma,
) => {
  return db.booking.create({
    data: {
      ...data,
      status: data.status ?? BookingStatus.pending,
    },
    select: {
      id: true,
    },
  });
};

const updateBooking = async (
  bookingId: string,
  data: UpdateBookingRecordInput,
  db: BookingRepositoryClient = prisma,
) => {
  return db.booking.update({
    where: { id: bookingId },
    data,
    select: {
      id: true,
    },
  });
};

const createBookingReschedule = async (
  data: CreateBookingRescheduleRecordInput,
  db: BookingRepositoryClient = prisma,
) => {
  return db.bookingReschedule.create({
    data,
    select: {
      id: true,
    },
  });
};

const listAdminBookings = async (
  filters: AdminBookingFilterInput,
  page: number,
  limit: number,
) => {
  return prisma.booking.findMany({
    where: buildAdminBookingWhereInput(filters),
    select: bookingListSelect,
    orderBy: [{ created_at: "desc" }, { booking_code: "desc" }],
    skip: (page - 1) * limit,
    take: limit,
  });
};

const countAdminBookings = async (filters: AdminBookingFilterInput) => {
  return prisma.booking.count({
    where: buildAdminBookingWhereInput(filters),
  });
};

export const bookingRepository = {
  findBookingById,
  findUserBookingById,
  listUserBookings,
  findActiveUserBookingForSlot,
  createBooking,
  updateBooking,
  createBookingReschedule,
  listAdminBookings,
  countAdminBookings,
};
