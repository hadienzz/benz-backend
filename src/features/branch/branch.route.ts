import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { branchController } from "./branch.controller";
import {
  branchIdParamSchema,
  branchSlotsQuerySchema,
  createBranchSchema,
  updateBranchSchema,
} from "./branch.schema";

const router = Router();

// Mengambil daftar seluruh cabang yang tersedia.
router.get("/", branchController.listBranches);

// Mengambil slot waktu yang tersedia pada cabang tertentu.
router.get(
  "/:branchId/slots",
  validate(branchIdParamSchema, "params"),
  validate(branchSlotsQuerySchema, "query"),
  branchController.getAvailableSlots,
);

// Mengambil detail satu cabang berdasarkan `branchId`.
router.get(
  "/:branchId",
  validate(branchIdParamSchema, "params"),
  branchController.getBranchDetail,
);

// Membuat data cabang baru (akses admin).
router.post(
  "/admin",
  verifyToken,
  validate(createBranchSchema),
  branchController.createBranch,
);

// Memperbarui data cabang berdasarkan `branchId` (akses admin).
router.patch(
  "/admin/:branchId",
  verifyToken,
  validate(branchIdParamSchema, "params"),
  validate(updateBranchSchema),
  branchController.updateBranch,
);

// Menonaktifkan cabang berdasarkan `branchId` (akses admin).
router.patch(
  "/admin/:branchId/deactivate",
  verifyToken,
  validate(branchIdParamSchema, "params"),
  branchController.deactivateBranch,
);

export default router;
