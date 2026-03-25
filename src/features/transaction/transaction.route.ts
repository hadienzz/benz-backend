import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { transactionController } from "./transaction.controller";
import { createServiceTransactionSchema } from "./transaction.schema";

const router = Router();

// Mencatat transaksi layanan baru (akses admin).
router.post(
  "/admin",
  verifyToken,
  validate(createServiceTransactionSchema),
  transactionController.createServiceTransaction,
);

export default router;
