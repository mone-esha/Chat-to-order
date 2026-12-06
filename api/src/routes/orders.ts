import type { FastifyInstance } from "fastify";
import { CreateOrderSchema } from "@chat-to-order/shared";
import { prisma } from "../db.js";
import { requireBotOrStaff } from "../guards.js";

export async function orderRoutes(app: FastifyInstance) {
  app.post("/orders", { preHandler: [requireBotOrStaff] }, async (req, reply) => {
    const parsed = CreateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "validation_error", issues: parsed.error.issues });
    }
    const { customerId, items, address, paymentMethod } = parsed.data;

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) return reply.status(400).send({ error: "unknown_customer" });

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: items.flatMap((i) => (i.variantId ? [i.variantId] : [])) } },
      include: { product: true },
    });

    const lines = [];
    for (const item of items) {
      const variant = variants.find((v) => v.id === item.variantId);
      if (!variant || variant.productId !== item.productId) {
        return reply.status(400).send({ error: "unknown_variant", item });
      }
      lines.push({ variant, quantity: item.quantity });
    }

    
    const order = await prisma.order.create({
      data: {
        customerId,
        address,
        paymentMethod,
        total: 0,
        items: {
          create: lines.map((l) => ({
            variantId: l.variant.id,
            quantity: l.quantity,
            unitPrice: 0,
            lineTotal: 0,
          })),
        },
      },
      include: { items: true },
    });

    return reply.status(201).send({
      id: order.id,
      customerId: order.customerId,
      items: order.items.map((i) => {
        const v = variants.find((x) => x.id === i.variantId)!;
        return {
          productId: v.productId,
          variantId: v.id,
          name: v.product.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        };
      }),
      total: order.total,
      status: order.status,
      address: order.address,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt.toISOString(),
    });
  });
}