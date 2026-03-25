import { NotificationType, Prisma } from "@prisma/client";

import prisma from "../../database/prisma";

type NotificationRepositoryClient = Pick<
  typeof prisma,
  "notification" | "notificationCategory" | "user"
>;

type NotificationListFilterInput = {
  type?: NotificationType;
  is_read?: boolean;
};

type CreateNotificationRecordInput = {
  user_id?: string | null;
  category_id: string;
  type: NotificationType;
  title: string;
  description: string;
  payload?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
};

type UpdateNotificationRecordInput = {
  is_read?: boolean;
  read_at?: Date | null;
};

const categorySelect = {
  id: true,
  name: true,
} satisfies Prisma.NotificationCategorySelect;

const notificationSelect = {
  id: true,
  user_id: true,
  category_id: true,
  type: true,
  title: true,
  description: true,
  payload: true,
  is_read: true,
  read_at: true,
  created_at: true,
  updated_at: true,
  category: {
    select: categorySelect,
  },
} satisfies Prisma.NotificationSelect;

const buildNotificationWhereInput = (
  userId: string,
  filters: NotificationListFilterInput,
): Prisma.NotificationWhereInput => ({
  user_id: userId,
  ...(filters.type ? { type: filters.type } : {}),
  ...(filters.is_read !== undefined ? { is_read: filters.is_read } : {}),
});

const findNotificationCategoryByName = async (
  name: string,
  db: Pick<typeof prisma, "notificationCategory"> = prisma,
) => {
  return db.notificationCategory.findUnique({
    where: { name },
    select: categorySelect,
  });
};

const createNotificationCategory = async (
  name: string,
  db: Pick<typeof prisma, "notificationCategory"> = prisma,
) => {
  return db.notificationCategory.create({
    data: { name },
    select: categorySelect,
  });
};

const findUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
    },
  });
};

const findUsersByIds = async (userIds: string[]) => {
  return prisma.user.findMany({
    where: {
      id: {
        in: userIds,
      },
    },
    select: {
      id: true,
    },
  });
};

const listAllUserIds = async () => {
  return prisma.user.findMany({
    select: {
      id: true,
    },
  });
};

const createNotification = async (
  data: CreateNotificationRecordInput,
  db: NotificationRepositoryClient = prisma,
) => {
  return db.notification.create({
    data,
    select: notificationSelect,
  });
};

const createManyNotifications = async (
  data: CreateNotificationRecordInput[],
  db: NotificationRepositoryClient = prisma,
) => {
  return db.notification.createMany({
    data,
  });
};

const listUserNotifications = async (
  userId: string,
  filters: NotificationListFilterInput,
  page: number,
  limit: number,
) => {
  return prisma.notification.findMany({
    where: buildNotificationWhereInput(userId, filters),
    select: notificationSelect,
    orderBy: [{ is_read: "asc" }, { created_at: "desc" }],
    skip: (page - 1) * limit,
    take: limit,
  });
};

const countUserNotifications = async (
  userId: string,
  filters: NotificationListFilterInput,
) => {
  return prisma.notification.count({
    where: buildNotificationWhereInput(userId, filters),
  });
};

const countUnreadNotifications = async (userId: string) => {
  return prisma.notification.count({
    where: {
      user_id: userId,
      is_read: false,
    },
  });
};

const findUserNotificationById = async (
  userId: string,
  notificationId: string,
  db: NotificationRepositoryClient = prisma,
) => {
  return db.notification.findFirst({
    where: {
      id: notificationId,
      user_id: userId,
    },
    select: notificationSelect,
  });
};

const updateNotification = async (
  notificationId: string,
  data: UpdateNotificationRecordInput,
  db: NotificationRepositoryClient = prisma,
) => {
  return db.notification.update({
    where: { id: notificationId },
    data,
    select: notificationSelect,
  });
};

const markAllNotificationsAsRead = async (
  userId: string,
  db: NotificationRepositoryClient = prisma,
) => {
  return db.notification.updateMany({
    where: {
      user_id: userId,
      is_read: false,
    },
    data: {
      is_read: true,
      read_at: new Date(),
    },
  });
};

export const notificationRepository = {
  findNotificationCategoryByName,
  createNotificationCategory,
  findUserById,
  findUsersByIds,
  listAllUserIds,
  createNotification,
  createManyNotifications,
  listUserNotifications,
  countUserNotifications,
  countUnreadNotifications,
  findUserNotificationById,
  updateNotification,
  markAllNotificationsAsRead,
};
