import z from "zod";

export const scanVoucherSchema = z.object({
  code: z.string().trim().min(1).max(120),
});

export type ScanVoucherInput = z.infer<typeof scanVoucherSchema>;
