import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { pointsController } from "./points.controller";
import {
  pointsHistoryQuerySchema,
  recentPointActivitiesQuerySchema,
} from "./points.schema";

const router = Router();

// Mengambil saldo poin terbaru milik user yang sedang login.
router.get("/balance", verifyToken, pointsController.getCurrentUserPointBalance);

// Mengambil riwayat poin user login dengan dukungan filter query.
router.get(
  "/history",
  verifyToken,
  validate(pointsHistoryQuerySchema, "query"),
  pointsController.getCurrentUserPointHistory,
);

// Mengambil aktivitas poin terbaru milik user login.
router.get(
  "/recent",
  verifyToken,
  validate(recentPointActivitiesQuerySchema, "query"),
  pointsController.getRecentPointActivities,
);

export default router;
