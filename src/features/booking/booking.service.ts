import { BookingStatus, Prisma, SlotStatus } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { generateEntityCode } from "../../utils/code.util";
import {
  formatDateOnly,
  formatTimeOnly,
  getDatePartsInTimeZone,
  parseDateOnly,
} from "../../utils/date.util";
import { branchRepository } from "../branch/branch.repository";
import { bookingRepository } from "./booking.repository";
import {
  AdminListBookingsQuery,
  AdminUpdateBookingStatusInput,
  CancelBookingInput,
  CreateBookingInput,
  RescheduleBookingInput,
} from "./booking.schema";

const SLOT_TIME_ZONE = "Asia/Jakarta";

type BookingListRecord = Awaited<
  ReturnType<typeof bookingRepository.listUserBookings>
>[number];
type BookingDetailRecord = NonNullable<
  Awaited<ReturnType<typeof bookingRepository.findBookingById>>
>;
type SlotRecord = NonNullable<
  Awaited<ReturnType<typeof branchRepository.findBranchSlotById>>
>;

const FINAL_BOOKING_STATUSES = new Set<BookingStatus>([
  BookingStatus.cancelled,
  BookingStatus.completed,
  BookingStatus.no_show,
]);

const mapSlot = (slot: BookingListRecord["slot"]) => ({
  id: slot.id,
  branch_id: slot.branch_id,
  slot_date: formatDateOnly(slot.slot_date),
  start_time: formatTimeOnly(slot.start_time),
  end_time: formatTimeOnly(slot.end_time),
  quota: slot.quota,
  booked_count: slot.booked_count,
  remaining_quota: Math.max(slot.quota - slot.booked_count, 0),
  status: slot.status,
});

const mapBranch = (branch: BookingListRecord["branch"]) => ({
  id: branch.id,
  name: branch.name,
  address: branch.address,
  city: branch.city,
  phone: branch.phone,
  is_active: branch.is_active,
});

const mapUser = (user: BookingListRecord["user"]) => ({
  id: user.id,
  email: user.email,
  phone: user.phone,
  full_name: user.full_name,
});

const mapBookingBase = (booking: BookingListRecord | BookingDetailRecord) => ({
  id: booking.id,
  booking_code: booking.booking_code,
  status: booking.status,
  vehicle_model: booking.vehicle_model,
  plate_number: booking.plate_number,
  notes: booking.notes,
  confirmed_at: booking.confirmed_at,
  cancelled_at: booking.cancelled_at,
  completed_at: booking.completed_at,
  created_at: booking.created_at,
  updated_at: booking.updated_at,
  user: mapUser(booking.user),
  branch: mapBranch(booking.branch),
  slot: mapSlot(booking.slot),
});

const mapBookingDetail = (booking: BookingDetailRecord) => ({
  ...mapBookingBase(booking),
  reschedules: booking.booking_reschedules.map((reschedule) => ({
    id: reschedule.id,
    reason: reschedule.reason,
    created_at: reschedule.created_at,
    updated_at: reschedule.updated_at,
    old_slot: mapSlot(reschedule.old_slot),
    new_slot: mapSlot(reschedule.new_slot),
  })),
});

const resolveSlotStatus = (quota: number, bookedCount: number) => {
  if (bookedCount >= quota) {
    return SlotStatus.full;
  }

  return SlotStatus.available;
};

const isUpcomingSlot = (slot: SlotRecord) => {
  const slotDateValue = formatDateOnly(slot.slot_date);
  const slotTimeValue = formatTimeOnly(slot.start_time);
  const now = getDatePartsInTimeZone(new Date(), SLOT_TIME_ZONE);

  return (
    slotDateValue > now.date ||
    (slotDateValue === now.date && slotTimeValue >= now.time)
  );
};

const assertMutableBooking = (status: BookingStatus) => {
  if (FINAL_BOOKING_STATUSES.has(status)) {
    throw new APIError("This booking can no longer be modified", 400);
  }
};

const assertSlotBelongsToBranch = (slot: SlotRecord, branchId: string) => {
  if (slot.branch_id !== branchId) {
    throw new APIError("Selected slot does not belong to the selected branch", 400);
  }
};

const assertSlotIsAvailable = (slot: SlotRecord) => {
  if (slot.status !== SlotStatus.available) {
    throw new APIError("Selected slot is not available", 400);
  }

  if (slot.booked_count >= slot.quota) {
    throw new APIError("Selected slot is fully booked", 400);
  }

  if (!isUpcomingSlot(slot)) {
    throw new APIError("Selected slot is no longer available", 400);
  }
};

const mergeNotesWithReason = (
  currentNotes: string | null,
  label: string,
  reason?: string,
) => {
  if (!reason) {
    return currentNotes;
  }

  if (!currentNotes) {
    return `${label}: ${reason}`;
  }

  return `${currentNotes}\n${label}: ${reason}`;
};

const getSlotDateRangeFilters = (query: AdminListBookingsQuery) => ({
  ...(query.slot_date_from
    ? { slot_date_from: parseDateOnly(query.slot_date_from) }
    : {}),
  ...(query.slot_date_to ? { slot_date_to: parseDateOnly(query.slot_date_to) } : {}),
});

const createBooking = async (userId: string, input: CreateBookingInput) => {
  const branch = await branchRepository.findActiveBranchById(input.branch_id);

  if (!branch) {
    throw new APIError("Branch not found", 404);
  }

  return prisma.$transaction(
    async (tx) => {
      const slot = await branchRepository.findBranchSlotById(input.slot_id, tx);

      if (!slot) {
        throw new APIError("Slot not found", 404);
      }

      assertSlotBelongsToBranch(slot, input.branch_id);
      assertSlotIsAvailable(slot);

      const existingBookingForSlot =
        await bookingRepository.findActiveUserBookingForSlot(
          userId,
          input.slot_id,
          tx,
        );

      if (existingBookingForSlot) {
        throw new APIError("You already have an active booking for this slot", 400);
      }

      const createdBooking = await bookingRepository.createBooking(
        {
          user_id: userId,
          branch_id: input.branch_id,
          slot_id: input.slot_id,
          booking_code: generateEntityCode("BOOK"),
          status: BookingStatus.pending,
          vehicle_model: input.vehicle_model ?? null,
          plate_number: input.plate_number ?? null,
          notes: input.notes ?? null,
        },
        tx,
      );

      await branchRepository.updateBranchSlot(
        slot.id,
        {
          booked_count: slot.booked_count + 1,
          status: resolveSlotStatus(slot.quota, slot.booked_count + 1),
        },
        tx,
      );

      const booking = await bookingRepository.findBookingById(createdBooking.id, tx);

      if (!booking) {
        throw new APIError("Booking not found after creation", 500);
      }

      return mapBookingDetail(booking);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const listCurrentUserBookings = async (userId: string) => {
  const bookings = await bookingRepository.listUserBookings(userId);

  return {
    items: bookings.map((booking) => mapBookingBase(booking)),
  };
};

const getBookingDetail = async (userId: string, bookingId: string) => {
  const booking = await bookingRepository.findUserBookingById(userId, bookingId);

  if (!booking) {
    throw new APIError("Booking not found", 404);
  }

  return mapBookingDetail(booking);
};

const rescheduleBooking = async (
  userId: string,
  bookingId: string,
  input: RescheduleBookingInput,
) => {
  const branch = await branchRepository.findActiveBranchById(input.branch_id);

  if (!branch) {
    throw new APIError("Branch not found", 404);
  }

  return prisma.$transaction(
    async (tx) => {
      const booking = await bookingRepository.findUserBookingById(userId, bookingId, tx);

      if (!booking) {
        throw new APIError("Booking not found", 404);
      }

      assertMutableBooking(booking.status);

      if (booking.slot_id === input.slot_id) {
        throw new APIError("Please choose a different slot to reschedule", 400);
      }

      const oldSlot = await branchRepository.findBranchSlotById(booking.slot_id, tx);
      const newSlot = await branchRepository.findBranchSlotById(input.slot_id, tx);

      if (!oldSlot || !newSlot) {
        throw new APIError("Slot not found", 404);
      }

      assertSlotBelongsToBranch(newSlot, input.branch_id);
      assertSlotIsAvailable(newSlot);

      const existingBookingForSlot =
        await bookingRepository.findActiveUserBookingForSlot(
          userId,
          input.slot_id,
          tx,
        );

      if (existingBookingForSlot && existingBookingForSlot.id !== booking.id) {
        throw new APIError("You already have an active booking for this slot", 400);
      }

      await branchRepository.updateBranchSlot(
        oldSlot.id,
        {
          booked_count: Math.max(oldSlot.booked_count - 1, 0),
          status: resolveSlotStatus(oldSlot.quota, Math.max(oldSlot.booked_count - 1, 0)),
        },
        tx,
      );

      await branchRepository.updateBranchSlot(
        newSlot.id,
        {
          booked_count: newSlot.booked_count + 1,
          status: resolveSlotStatus(newSlot.quota, newSlot.booked_count + 1),
        },
        tx,
      );

      await bookingRepository.updateBooking(
        booking.id,
        {
          branch_id: input.branch_id,
          slot_id: input.slot_id,
          status: BookingStatus.rescheduled,
        },
        tx,
      );

      await bookingRepository.createBookingReschedule(
        {
          booking_id: booking.id,
          old_slot_id: oldSlot.id,
          new_slot_id: newSlot.id,
          reason: input.reason ?? null,
        },
        tx,
      );

      const updatedBooking = await bookingRepository.findBookingById(booking.id, tx);

      if (!updatedBooking) {
        throw new APIError("Booking not found after reschedule", 500);
      }

      return mapBookingDetail(updatedBooking);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const cancelBooking = async (
  userId: string,
  bookingId: string,
  input: CancelBookingInput,
) => {
  return prisma.$transaction(
    async (tx) => {
      const booking = await bookingRepository.findUserBookingById(userId, bookingId, tx);

      if (!booking) {
        throw new APIError("Booking not found", 404);
      }

      assertMutableBooking(booking.status);

      const slot = await branchRepository.findBranchSlotById(booking.slot_id, tx);

      if (!slot) {
        throw new APIError("Slot not found", 404);
      }

      await bookingRepository.updateBooking(
        booking.id,
        {
          status: BookingStatus.cancelled,
          cancelled_at: new Date(),
          notes: mergeNotesWithReason(
            booking.notes,
            "Cancellation reason",
            input.reason,
          ),
        },
        tx,
      );

      await branchRepository.updateBranchSlot(
        slot.id,
        {
          booked_count: Math.max(slot.booked_count - 1, 0),
          status: resolveSlotStatus(slot.quota, Math.max(slot.booked_count - 1, 0)),
        },
        tx,
      );

      const updatedBooking = await bookingRepository.findBookingById(booking.id, tx);

      if (!updatedBooking) {
        throw new APIError("Booking not found after cancellation", 500);
      }

      return mapBookingDetail(updatedBooking);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const listAdminBookings = async (query: AdminListBookingsQuery) => {
  const filters = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.branch_id ? { branch_id: query.branch_id } : {}),
    ...(query.user_id ? { user_id: query.user_id } : {}),
    ...(query.booking_code ? { booking_code: query.booking_code } : {}),
    ...getSlotDateRangeFilters(query),
  };

  const [bookings, total] = await Promise.all([
    bookingRepository.listAdminBookings(filters, query.page, query.limit),
    bookingRepository.countAdminBookings(filters),
  ]);

  return {
    items: bookings.map((booking) => mapBookingBase(booking)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.max(Math.ceil(total / query.limit), 1),
    },
  };
};

const updateBookingStatus = async (
  bookingId: string,
  input: AdminUpdateBookingStatusInput,
) => {
  if (input.status === BookingStatus.rescheduled) {
    throw new APIError("Use the reschedule flow to mark a booking as rescheduled", 400);
  }

  return prisma.$transaction(
    async (tx) => {
      const booking = await bookingRepository.findBookingById(bookingId, tx);

      if (!booking) {
        throw new APIError("Booking not found", 404);
      }

      if (
        FINAL_BOOKING_STATUSES.has(booking.status) &&
        booking.status !== input.status
      ) {
        throw new APIError("This booking status can no longer be changed", 400);
      }

      if (input.status === BookingStatus.cancelled) {
        if (booking.status !== BookingStatus.cancelled) {
          const slot = await branchRepository.findBranchSlotById(booking.slot_id, tx);

          if (!slot) {
            throw new APIError("Slot not found", 404);
          }

          await branchRepository.updateBranchSlot(
            slot.id,
            {
              booked_count: Math.max(slot.booked_count - 1, 0),
              status: resolveSlotStatus(
                slot.quota,
                Math.max(slot.booked_count - 1, 0),
              ),
            },
            tx,
          );
        }

        await bookingRepository.updateBooking(
          booking.id,
          {
            status: BookingStatus.cancelled,
            cancelled_at: booking.cancelled_at ?? new Date(),
            notes:
              input.notes ??
              mergeNotesWithReason(booking.notes, "Cancellation reason", input.reason),
          },
          tx,
        );
      } else {
        await bookingRepository.updateBooking(
          booking.id,
          {
            status: input.status,
            confirmed_at:
              input.status === BookingStatus.confirmed
                ? booking.confirmed_at ?? new Date()
                : booking.confirmed_at,
            completed_at:
              input.status === BookingStatus.completed
                ? booking.completed_at ?? new Date()
                : booking.completed_at,
            notes: input.notes ?? booking.notes,
          },
          tx,
        );
      }

      const updatedBooking = await bookingRepository.findBookingById(booking.id, tx);

      if (!updatedBooking) {
        throw new APIError("Booking not found after status update", 500);
      }

      return mapBookingDetail(updatedBooking);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

export const bookingService = {
  createBooking,
  listCurrentUserBookings,
  getBookingDetail,
  rescheduleBooking,
  cancelBooking,
  listAdminBookings,
  updateBookingStatus,
};
