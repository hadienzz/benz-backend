import { BookingStatus } from "@prisma/client";
import z from "zod";

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");

export const bookingIdParamSchema = z.object({
  bookingId: z.string().uuid(),
});

export const createBookingSchema = z.object({
  branch_id: z.string().uuid(),
  slot_id: z.string().uuid(),
  vehicle_model: z.string().trim().min(1).max(120).optional(),
  plate_number: z.string().trim().min(1).max(40).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const rescheduleBookingSchema = z.object({
  branch_id: z.string().uuid(),
  slot_id: z.string().uuid(),
  reason: z.string().trim().max(500).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const adminListBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  branch_id: z.string().uuid().optional(),
  user_id: z.string().uuid().optional(),
  booking_code: z.string().trim().min(1).max(80).optional(),
  slot_date_from: dateOnlySchema.optional(),
  slot_date_to: dateOnlySchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminUpdateBookingStatusSchema = z.object({
  status: z.nativeEnum(BookingStatus),
  notes: z.string().trim().max(500).optional(),
  reason: z.string().trim().max(500).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type AdminListBookingsQuery = z.infer<
  typeof adminListBookingsQuerySchema
>;
export type AdminUpdateBookingStatusInput = z.infer<
  typeof adminUpdateBookingStatusSchema
>;
