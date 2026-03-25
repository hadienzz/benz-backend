import express, { NextFunction, Request, Response } from "express";
import cookieParser from "cookie-parser";

import authRouter from "./features/auth/auth.route";
import bookingRouter from "./features/booking/booking.route";
import branchRouter from "./features/branch/branch.route";
import dashboardRouter from "./features/dashboard/dashboard.route";
import notificationRouter from "./features/notification/notification.route";
import offerRouter from "./features/offer/offer.route";
import pointsRouter from "./features/points/points.route";
import rewardRouter from "./features/reward/reward.route";
import transactionRouter from "./features/transaction/transaction.route";
import voucherRouter from "./features/voucher/voucher.route";
import { errorHandler } from "./middleware/error.middleware";
import { APIResponse } from "./utils/response.util";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/branches", branchRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/points", pointsRouter);
app.use("/api/vouchers", voucherRouter);
app.use("/api/rewards", rewardRouter);
app.use("/api/offers", offerRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/notifications", notificationRouter);

app.get(
  "/api/health",
  (req: Request, res: Response<APIResponse>, next: NextFunction) => {
    try {
      res.status(200).json({
        status: "success",
        message: "API is healthy",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.use(errorHandler);

export default app;
