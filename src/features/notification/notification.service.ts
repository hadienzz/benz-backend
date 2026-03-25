import { NotificationType, Prisma } from "@prisma/client";

import prisma from "../../database/prisma";
import { APIError } from "../../middleware/error.middleware";
import { notificationRepository } from "./notification.repository";
import {
  BroadcastNotificationInput,
  CreateNotificationInput,
  ListNotificationsQuery,
} from "./notification.schema";

type NotificationRecord = Awaited<
  ReturnType<typeof notificationRepository.listUserNotifications>
>[number];
type NotificationMappedRecord = {
  id: string;
  user_id: string | null;
  category_id: string;
  type: NotificationType;
  title: string;
  description: string;
  payload: Prisma.JsonValue;
  is_read: boolean;
  read_at: Date | null;
  created_at: Date;
  updated_at: Date;
  category?: {
    id: string;
    name: string;
  } | null;
};

const normalizeCategoryName = (value: string) => value.trim().toLowerCase();

const toNotificationPayload = (payload?: Record<string, unknown>) =>
  payload as
    | Prisma.InputJsonValue
    | Prisma.NullableJsonNullValueInput
    | undefined;

const mapNotification = (notification: NotificationMappedRecord) => ({
  id: notification.id,
  user_id: notification.user_id,
  category_id: notification.category_id,
  type: notification.type,
  title: notification.title,
  description: notification.description,
  payload: notification.payload,
  is_read: notification.is_read,
  read_at: notification.read_at,
  created_at: notification.created_at,
  updated_at: notification.updated_at,
  category: notification.category ?? null,
});

const getOrCreateCategory = async (
  categoryName: string,
  db: Pick<typeof prisma, "notificationCategory">,
) => {
  const normalizedCategoryName = normalizeCategoryName(categoryName);
  const existingCategory = await notificationRepository.findNotificationCategoryByName(
    normalizedCategoryName,
    db,
  );

  if (existingCategory) {
    return existingCategory;
  }

  return notificationRepository.createNotificationCategory(normalizedCategoryName, db);
};

const listCurrentUserNotifications = async (
  userId: string,
  query: ListNotificationsQuery,
) => {
  const filters = {
    ...(query.type ? { type: query.type } : {}),
    ...(query.is_read !== undefined ? { is_read: query.is_read } : {}),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    notificationRepository.listUserNotifications(
      userId,
      filters,
      query.page,
      query.limit,
    ),
    notificationRepository.countUserNotifications(userId, filters),
    notificationRepository.countUnreadNotifications(userId),
  ]);

  return {
    items: notifications.map((notification) => mapNotification(notification)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.max(Math.ceil(total / query.limit), 1),
      unread_count: unreadCount,
    },
  };
};

const getUnreadNotificationCount = async (userId: string) => {
  const unreadCount = await notificationRepository.countUnreadNotifications(userId);

  return {
    unread_count: unreadCount,
  };
};

const markNotificationAsRead = async (userId: string, notificationId: string) => {
  const notification = await notificationRepository.findUserNotificationById(
    userId,
    notificationId,
  );

  if (!notification) {
    throw new APIError("Notification not found", 404);
  }

  if (notification.is_read) {
    return mapNotification(notification);
  }

  const updatedNotification = await notificationRepository.updateNotification(
    notificationId,
    {
      is_read: true,
      read_at: new Date(),
    },
  );

  return mapNotification(updatedNotification);
};

const markAllNotificationsAsRead = async (userId: string) => {
  const result = await notificationRepository.markAllNotificationsAsRead(userId);

  return {
    updated_count: result.count,
  };
};

const createNotification = async (input: CreateNotificationInput) => {
  const user = await notificationRepository.findUserById(input.user_id);

  if (!user) {
    throw new APIError("User not found", 404);
  }

  return prisma.$transaction(
    async (tx) => {
      const category = await getOrCreateCategory(input.category_name, tx);
      const notification = await notificationRepository.createNotification(
        {
          user_id: input.user_id,
          category_id: category.id,
          type: input.type,
          title: input.title,
          description: input.description,
          payload: toNotificationPayload(input.payload),
        },
        tx,
      );

      return mapNotification(notification);
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

const broadcastNotification = async (input: BroadcastNotificationInput) => {
  const recipients = input.user_ids?.length
    ? await notificationRepository.findUsersByIds(input.user_ids)
    : await notificationRepository.listAllUserIds();

  if (!recipients.length) {
    throw new APIError("No notification recipients found", 400);
  }

  if (input.user_ids?.length && recipients.length !== input.user_ids.length) {
    throw new APIError("One or more recipients were not found", 404);
  }

  return prisma.$transaction(
    async (tx) => {
      const category = await getOrCreateCategory(input.category_name, tx);
      const payload = toNotificationPayload(input.payload);

      const createManyResult = await notificationRepository.createManyNotifications(
        recipients.map((recipient) => ({
          user_id: recipient.id,
          category_id: category.id,
          type: input.type,
          title: input.title,
          description: input.description,
          payload,
        })),
        tx,
      );

      return {
        category,
        total_recipients: recipients.length,
        created_count: createManyResult.count,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

export const notificationService = {
  listCurrentUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  createNotification,
  broadcastNotification,
};
