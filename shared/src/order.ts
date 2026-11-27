import { z } from "zod";

// 1. AI Extraction Schema (For the Bot)
export const ExtractedOrder = z.object({
  items: z.array(z.object({
    rawName: z.string(),
    quantity: z.number().int().positive().default(1),
    size: z.string().nullable(),
    color: z.string().nullable(),
  })),
  address: z.string().nullable(),
  paymentMethod: z.enum(["cod", "bkash", "nagad"]).nullable(),
  language: z.enum(["en", "bn", "banglish", "mixed"]).nullable(), // Added nullable
  missing: z.array(z.string()),
});
export type ExtractedOrder = z.infer<typeof ExtractedOrder>;

// 2. Catalog Product Schema (For Person B's API)
export const Product = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().positive(),
  aliases: z.array(z.string()),
  variants: z.array(z.object({
    size: z.string(),
    stock: z.number().int().nonnegative(),
  })),
});
export type Product = z.infer<typeof Product>;

// 3. Final Order Schema (For POST /orders)

export const CreateOrderPayload = z.object({
  customerId: z.string(),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().int().positive(),
    size: z.string().nullable(),
  })),
  address: z.string(), // Address is required here because we only send after confirmation
  paymentMethod: z.enum(["cod", "bkash", "nagad"]),
});
export type CreateOrderPayload = z.infer<typeof CreateOrderPayload>;