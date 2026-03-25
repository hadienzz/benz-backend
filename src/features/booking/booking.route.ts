import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import {
  adminListBookingsQuerySchema,
  adminUpdateBookingStatusSchema,
  bookingIdParamSchema,
  cancelBookingSchema,
  createBookingSchema,
  rescheduleBookingSchema,
} from "./booking.schema";

const router = Router();

// Membuat booking baru untuk user yang sedang login.
router.post(
  "/",
  verifyToken,
  validate(createBookingSchema),
  bookingController.createBooking,
);

// Mengambil daftar booking milik user yang sedang login.
router.get("/my", verifyToken, bookingController.listCurrentUserBookings);

// Mengambil daftar booking untuk kebutuhan admin dengan filter query.
router.get(
  "/admin",
  verifyToken,
  validate(adminListBookingsQuerySchema, "query"),
  bookingController.listAdminBookings,
);

// Memperbarui status booking berdasarkan `bookingId` (akses admin).
router.patch(
  "/admin/:bookingId/status",
  verifyToken,
  validate(bookingIdParamSchema, "params"),
  validate(adminUpdateBookingStatusSchema),
  bookingController.updateBookingStatus,
);

// Mengambil detail booking berdasarkan `bookingId`.
router.get(
  "/:bookingId",
  verifyToken,
  validate(bookingIdParamSchema, "params"),
  bookingController.getBookingDetail,
);

// Menjadwalkan ulang booking berdasarkan `bookingId`.
router.patch(
  "/:bookingId/reschedule",
  verifyToken,
  validate(bookingIdParamSchema, "params"),
  validate(rescheduleBookingSchema),
  bookingController.rescheduleBooking,
);

// Membatalkan booking berdasarkan `bookingId`.
router.patch(
  "/:bookingId/cancel",
  verifyToken,
  validate(bookingIdParamSchema, "params"),
  validate(cancelBookingSchema),
  bookingController.cancelBooking,
);

export default router;
