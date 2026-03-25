import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { bookingService } from "./booking.service";
import { AdminListBookingsQuery } from "./booking.schema";

const createBooking = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await bookingService.createBooking(req.user!.id, req.body);

    res.status(201).json({
      status: "success",
      message: "Booking created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const listCurrentUserBookings = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await bookingService.listCurrentUserBookings(req.user!.id);

    res.status(200).json({
      status: "success",
      message: "Bookings fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getBookingDetail = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { bookingId } = req.params as unknown as { bookingId: string };
    const data = await bookingService.getBookingDetail(
      req.user!.id,
      bookingId,
    );

    res.status(200).json({
      status: "success",
      message: "Booking fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const rescheduleBooking = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { bookingId } = req.params as unknown as { bookingId: string };
    const data = await bookingService.rescheduleBooking(
      req.user!.id,
      bookingId,
      req.body,
    );

    res.status(200).json({
      status: "success",
      message: "Booking rescheduled successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { bookingId } = req.params as unknown as { bookingId: string };
    const data = await bookingService.cancelBooking(
      req.user!.id,
      bookingId,
      req.body,
    );

    res.status(200).json({
      status: "success",
      message: "Booking cancelled successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const listAdminBookings = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as AdminListBookingsQuery;
    const data = await bookingService.listAdminBookings(query);

    res.status(200).json({
      status: "success",
      message: "Admin bookings fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateBookingStatus = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { bookingId } = req.params as unknown as { bookingId: string };
    const data = await bookingService.updateBookingStatus(
      bookingId,
      req.body,
    );

    res.status(200).json({
      status: "success",
      message: "Booking status updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  listCurrentUserBookings,
  getBookingDetail,
  rescheduleBooking,
  cancelBooking,
  listAdminBookings,
  updateBookingStatus,
};
