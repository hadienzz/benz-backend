import z from "zod";

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");

const timeOnlySchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Time must use HH:mm format");

const branchSlotInputSchema = z.object({
  id: z.string().uuid().optional(),
  slot_date: dateOnlySchema,
  start_time: timeOnlySchema,
  end_time: timeOnlySchema,
  quota: z.coerce.number().int().min(1).max(100),
});

export const branchIdParamSchema = z.object({
  branchId: z.string().uuid(),
});

export const branchSlotsQuerySchema = z.object({
  date: dateOnlySchema.optional(),
});

export const createBranchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(255),
  city: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(20).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  slots: z.array(branchSlotInputSchema).optional(),
});

export const updateBranchSchema = createBranchSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
