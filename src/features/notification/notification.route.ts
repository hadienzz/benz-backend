import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { notificationController } from "./notification.controller";
import {
  broadcastNotificationSchema,
  createNotificationSchema,
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from "./notification.schema";

const router = Router();

// Mengambil daftar notifikasi milik user yang sedang login.
router.get(
  "/my",
  verifyToken,
  validate(listNotificationsQuerySchema, "query"),
  notificationController.listCurrentUserNotifications,
);

// Mengambil jumlah notifikasi yang belum dibaca oleh user login.
router.get(
  "/unread-count",
  verifyToken,
  notificationController.getUnreadNotificationCount,
);

// Menandai semua notifikasi user login sebagai sudah dibaca.
router.patch(
  "/read-all",
  verifyToken,
  notificationController.markAllNotificationsAsRead,
);

// Menandai satu notifikasi tertentu sebagai sudah dibaca.
router.patch(
  "/:notificationId/read",
  verifyToken,
  validate(notificationIdParamSchema, "params"),
  notificationController.markNotificationAsRead,
);

// Membuat notifikasi baru untuk target tertentu (akses admin).
router.post(
  "/admin",
  verifyToken,
  validate(createNotificationSchema),
  notificationController.createNotification,
);

// Mengirim notifikasi broadcast ke banyak user (akses admin).
router.post(
  "/admin/broadcast",
  verifyToken,
  validate(broadcastNotificationSchema),
  notificationController.broadcastNotification,
);

export default router;
