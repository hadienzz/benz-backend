import { OfferStatus } from "@prisma/client";
import z from "zod";

export const offerIdParamSchema = z.object({
  offerId: z.string().uuid(),
});

export const listActiveOffersQuerySchema = z.object({
  branch_id: z.string().uuid().optional(),
  tier_id: z.string().uuid().optional(),
  date: z.coerce.date().optional(),
});

export const createOfferSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional(),
  terms: z.string().trim().max(2000).optional(),
  min_tier_id: z.string().uuid().optional().nullable(),
  branch_id: z.string().uuid().optional().nullable(),
  start_at: z.coerce.date(),
  end_at: z.coerce.date().optional().nullable(),
  status: z.nativeEnum(OfferStatus).optional(),
});

export const updateOfferSchema = createOfferSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export type ListActiveOffersQuery = z.infer<typeof listActiveOffersQuerySchema>;
export type CreateOfferInput = z.infer<typeof createOfferSchema>;
export type UpdateOfferInput = z.infer<typeof updateOfferSchema>;
