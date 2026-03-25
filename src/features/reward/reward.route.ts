import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { rewardController } from "./reward.controller";
import {
  createRewardSchema,
  rewardHistoryQuerySchema,
  rewardIdParamSchema,
  updateRewardSchema,
} from "./reward.schema";

const router = Router();

// Mengambil daftar reward aktif yang bisa dilihat semua pengguna.
router.get("/", rewardController.listActiveRewards);

// Mengambil riwayat penukaran reward milik user yang sedang login.
router.get(
  "/my-redemptions",
  verifyToken,
  validate(rewardHistoryQuerySchema, "query"),
  rewardController.listCurrentUserRedemptionHistory,
);

// Membuat reward baru (akses admin, perlu autentikasi).
router.post(
  "/admin",
  verifyToken,
  validate(createRewardSchema),
  rewardController.createReward,
);

// Memperbarui data reward berdasarkan `rewardId` (akses admin).
router.patch(
  "/admin/:rewardId",
  verifyToken,
  validate(rewardIdParamSchema, "params"),
  validate(updateRewardSchema),
  rewardController.updateReward,
);

// Menonaktifkan reward berdasarkan `rewardId` agar tidak bisa ditukar lagi (akses admin).
router.patch(
  "/admin/:rewardId/deactivate",
  verifyToken,
  validate(rewardIdParamSchema, "params"),
  rewardController.deactivateReward,
);

// Menukar (redeem) reward tertentu berdasarkan `rewardId` oleh user yang login.
router.post(
  "/:rewardId/redeem",
  verifyToken,
  validate(rewardIdParamSchema, "params"),
  rewardController.redeemReward,
);

// Mengambil detail satu reward berdasarkan `rewardId`.
router.get(
  "/:rewardId",
  validate(rewardIdParamSchema, "params"),
  rewardController.getRewardDetail,
);

export default router;
