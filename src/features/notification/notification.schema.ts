import { NotificationType } from "@prisma/client";
import z from "zod";

const booleanQuerySchema = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

export const notificationIdParamSchema = z.object({
  notificationId: z.string().uuid(),
});

export const listNotificationsQuerySchema = z.object({
  type: z.nativeEnum(NotificationType).optional(),
  is_read: booleanQuerySchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createNotificationSchema = z.object({
  user_id: z.string().uuid(),
  category_name: z.string().trim().min(1).max(80),
  type: z.nativeEnum(NotificationType),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(1000),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export const broadcastNotificationSchema = z.object({
  user_ids: z.array(z.string().uuid()).min(1).optional(),
  category_name: z.string().trim().min(1).max(80),
  type: z.nativeEnum(NotificationType),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(1000),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type BroadcastNotificationInput = z.infer<
  typeof broadcastNotificationSchema
>;
