import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { voucherController } from "./voucher.controller";
import { scanVoucherSchema } from "./voucher.schema";

const router = Router();

// Melakukan scan voucher untuk validasi dan proses redeem.
router.post(
  "/scan",
  verifyToken,
  validate(scanVoucherSchema),
  voucherController.scanVoucher,
);

export default router;
