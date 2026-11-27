import { z } from 'zod';

export const PaymentMethodSchema = z.enum(['cod', 'bkash', 'nagad']);
export const OrderStatusSchema = z.enum([
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]);

// What the bot's LLM produces
export const ExtractedOrderSchema = z.object({
  items: z.array(
    z.object({
      rawName: z.string(),
      quantity: z.number().int().positive().default(1),
      size: z.string().nullable(),
      color: z.string().nullable(),
    }),
  ),
  address: z.string().nullable(),
  paymentMethod: PaymentMethodSchema.nullable(),
  language: z.enum(['en', 'bn', 'banglish', 'mixed']).nullable(), // Fixed!
  missing: z.array(z.string()),
});

// For GET /products (B4)
export const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().nonnegative(),
  aliases: z.array(z.string()),
  variants: z.array(
    z.object({
      id: z.string(),
      size: z.string().nullable(),
      color: z.string().nullable(),
      stock: z.number().int().nonnegative(),
    }),
  ),
});

// Bot -> POST /orders. No prices: the server computes them.
export const CreateOrderSchema = z.object({
  customerId: z.string(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variantId: z.string().nullable(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
  address: z.string().min(1),
  paymentMethod: PaymentMethodSchema,
});

// A saved order, as returned by the API
export const OrderSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  items: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().nullable(),
      name: z.string(),
      quantity: z.number().int().positive(),
      unitPrice: z.number().nonnegative(),
    }),
  ),
  total: z.number().nonnegative(),
  status: OrderStatusSchema,
  address: z.string(),
  paymentMethod: PaymentMethodSchema,
  createdAt: z.string(),
});

export type ExtractedOrder = z.infer<typeof ExtractedOrderSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type CreateOrder = z.infer<typeof CreateOrderSchema>;
export type Order = z.infer<typeof OrderSchema>;
