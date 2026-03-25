import z from "zod";

export const createServiceTransactionSchema = z.object({
  user_id: z.string().uuid(),
  branch_id: z.string().uuid(),
  booking_id: z.string().uuid().optional(),
  service_amount: z.coerce.number().min(0),
  part_amount: z.coerce.number().min(0).default(0),
  total_amount: z.coerce.number().min(0),
  points_awarded: z.coerce.number().int().min(0),
  transacted_at: z.coerce.date(),
});

export type CreateServiceTransactionInput = z.infer<
  typeof createServiceTransactionSchema
>;
