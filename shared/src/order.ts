import { z } from "zod";

export const ExtractedOrder = z.object({
  items: z.array(z.object({
    rawName: z.string(),
    quantity: z.number().int().positive().default(1),
    size: z.string().nullable(),
    color: z.string().nullable(),
  })),
  address: z.string().nullable(),
  paymentMethod: z.enum(["cod", "bkash", "nagad"]).nullable(),
  language: z.enum(["en", "bn", "banglish", "mixed"]).nullable(), // <--- Added .nullable() here
  missing: z.array(z.string()),
});

export type ExtractedOrder = z.infer<typeof ExtractedOrder>;