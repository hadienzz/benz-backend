import z from "zod";

export const pointsHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const recentPointActivitiesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

export type PointsHistoryQuery = z.infer<typeof pointsHistoryQuerySchema>;
export type RecentPointActivitiesQuery = z.infer<
  typeof recentPointActivitiesQuerySchema
>;
