import { RewardStatus } from "@prisma/client";
import z from "zod";

export const rewardIdParamSchema = z.object({
  rewardId: z.string().uuid(),
});

export const rewardHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createRewardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional(),
  points_cost: z.coerce.number().int().min(1),
  stock: z.coerce.number().int().min(0).optional().nullable(),
  start_at: z.coerce.date(),
  end_at: z.coerce.date().optional().nullable(),
  status: z.nativeEnum(RewardStatus).optional(),
});

export const updateRewardSchema = createRewardSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export type RewardHistoryQuery = z.infer<typeof rewardHistoryQuerySchema>;
export type CreateRewardInput = z.infer<typeof createRewardSchema>;
export type UpdateRewardInput = z.infer<typeof updateRewardSchema>;
