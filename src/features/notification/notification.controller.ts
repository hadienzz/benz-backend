import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { notificationService } from "./notification.service";
import { ListNotificationsQuery } from "./notification.schema";

const listCurrentUserNotifications = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as ListNotificationsQuery;
    const data = await notificationService.listCurrentUserNotifications(
      req.user!.id,
      query,
    );

    res.status(200).json({
      status: "success",
      message: "Notifications fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getUnreadNotificationCount = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await notificationService.getUnreadNotificationCount(req.user!.id);

    res.status(200).json({
      status: "success",
      message: "Unread notification count fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const markNotificationAsRead = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { notificationId } = req.params as unknown as { notificationId: string };
    const data = await notificationService.markNotificationAsRead(
      req.user!.id,
      notificationId,
    );

    res.status(200).json({
      status: "success",
      message: "Notification marked as read",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const markAllNotificationsAsRead = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await notificationService.markAllNotificationsAsRead(req.user!.id);

    res.status(200).json({
      status: "success",
      message: "Notifications marked as read",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const createNotification = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await notificationService.createNotification(req.body);

    res.status(201).json({
      status: "success",
      message: "Notification created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const broadcastNotification = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await notificationService.broadcastNotification(req.body);

    res.status(201).json({
      status: "success",
      message: "Notifications broadcast successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const notificationController = {
  listCurrentUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  createNotification,
  broadcastNotification,
};
