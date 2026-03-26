import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { offerController } from "./offer.controller";
import {
  createOfferSchema,
  listActiveOffersQuerySchema,
  offerIdParamSchema,
  updateOfferSchema,
} from "./offer.schema";

const router = Router();

// Mengambil daftar offer aktif yang tersedia untuk pengguna.
router.get(
  "/",
  validate(listActiveOffersQuerySchema, "query"),
  offerController.listActiveOffers,
);

// Membuat offer baru (akses admin).
router.post(
  "/admin",
  verifyToken,
  validate(createOfferSchema),
  offerController.createOffer,
);

// Memperbarui data offer berdasarkan `offerId` (akses admin).
router.patch(
  "/admin/:offerId",
  verifyToken,
  validate(offerIdParamSchema, "params"),
  validate(updateOfferSchema),
  offerController.updateOffer,
);

// Menonaktifkan offer berdasarkan `offerId` (akses admin).
router.patch(
  "/admin/:offerId/deactivate",
  verifyToken,
  validate(offerIdParamSchema, "params"),
  offerController.deactivateOffer,
);

// Mengambil detail satu offer berdasarkan `offerId`.
router.get(
  "/:offerId",
  validate(offerIdParamSchema, "params"),
  offerController.getOfferDetail,
);

export default router;
