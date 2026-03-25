import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { dashboardController } from "./dashboard.controller";
import { dashboardSummaryQuerySchema } from "./dashboard.schema";

const router = Router();

// Mengambil ringkasan data dashboard berdasarkan filter query.
router.get(
  "/summary",
  verifyToken,
  validate(dashboardSummaryQuerySchema, "query"),
  dashboardController.getDashboardSummary,
);

export default router;
