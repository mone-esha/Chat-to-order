import type { FastifyInstance } from "fastify";
import { CreateOrderSchema } from "../shared-schemas.js";
import { prisma } from "../db.js";
import { requireBotOrStaff } from "../guards.js";

export async function orderRoutes(app: FastifyInstance) {
  app.post("/orders", { preHandler: [requireBotOrStaff] }, async (request, reply) => {
    const parsed = CreateOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const { customerId, items, address, paymentMethod } = parsed.data;

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      return reply.status(404).send({ error: "customer_not_found" });
    }

    
    const variantIds = items
      .map((i) => i.variantId)
      .filter((id): id is string => typeof id === "string" && id.length > 0);

    if (variantIds.length !== items.length) {
      return reply.status(400).send({ error: "every_item_requires_a_variant" });
    }

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
    });
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    for (const item of items) {
      if (!variantMap.has(item.variantId!)) {
        return reply.status(400).send({ error: `variant_not_found:${item.variantId}` });
      }
    }

    // B6: server computes all prices. No client-sent price is trusted.
    let total = 0;
    const itemData = items.map((item) => {
      const variant = variantMap.get(item.variantId!)!;
      const lineTotal = variant.price * item.quantity;
      total += lineTotal;
      return {
        variantId: variant.id,
        quantity: item.quantity,
        unitPrice: variant.price,
        lineTotal,
      };
    });

    const order = await prisma.order.create({
      data: {
        customerId,
        address,
        paymentMethod,
        total,
        status: "pending",
        items: { create: itemData },
      },
      include: {
        items: {
          include: { variant: { include: { product: true } } },
        },
      },
    });

    return reply.status(201).send({
      id: order.id,
      customerId: order.customerId,
      items: order.items.map((i) => ({
        productId: i.variant.productId,
        variantId: i.variantId,
        name: i.variant.product.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
      total: order.total,
      status: order.status,
      address: order.address,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt.toISOString(),
    });
  });
}