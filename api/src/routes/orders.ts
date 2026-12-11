import type { FastifyInstance } from "fastify";
import { CreateOrderSchema } from "../shared-schemas.js";
import { prisma } from "../db.js";
import { requireBotOrStaff } from "../guards.js";

function orderFingerprint(items: { variantId: string; quantity: number }[]): string {
  return items
    .map((i) => `${i.variantId}:${i.quantity}`)
    .sort()
    .join("|");
}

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

    // Resolve every item to a concrete variant id.
    // - If the bot sent a variantId, use it.
    // - If it sent null, the product must have exactly one variant; use it.
    const resolvedVariantIds: string[] = [];
    for (const item of items) {
      if (item.variantId) {
        resolvedVariantIds.push(item.variantId);
        continue;
      }
      const productVariants = await prisma.productVariant.findMany({
        where: { productId: item.productId },
      });
      if (productVariants.length !== 1) {
        return reply.status(400).send({
          error: "ambiguous_variant",
          productId: item.productId,
          variantCount: productVariants.length,
          hint:
            productVariants.length === 0
              ? "product has no variants"
              : "product has multiple variants; specify variantId",
        });
      }
      resolvedVariantIds.push(productVariants[0].id);
    }

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: resolvedVariantIds } },
    });
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    for (let idx = 0; idx < items.length; idx++) {
      const variantId = resolvedVariantIds[idx]!;
      const item = items[idx]!;
      const variant = variantMap.get(variantId);
      if (!variant) {
        return reply.status(400).send({ error: `variant_not_found:${variantId}` });
      }
      if (variant.productId !== item.productId) {
        return reply
          .status(400)
          .send({ error: `variant_product_mismatch:${variantId}:${item.productId}` });
      }
    }

    let total = 0;
    const itemData = items.map((item, idx) => {
      const variantId = resolvedVariantIds[idx]!;
      const variant = variantMap.get(variantId)!;
      const lineTotal = variant.price * item.quantity;
      total += lineTotal;
      return {
        variantId,
        quantity: item.quantity,
        unitPrice: variant.price,
        lineTotal,
      };
    });

    // B8: duplicate detection — same customer + same items + same address within 10 min
    const fingerprint = orderFingerprint(itemData);
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const recentOrders = await prisma.order.findMany({
      where: { customerId, createdAt: { gte: tenMinutesAgo } },
      include: {
        items: { include: { variant: { include: { product: true } } } },
      },
    });

    const duplicate = recentOrders.find((o) => {
      const existing = o.items.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
      }));
      return orderFingerprint(existing) === fingerprint && o.address === address;
    });

    if (duplicate) {
      return reply.status(200).send({
        id: duplicate.id,
        customerId: duplicate.customerId,
        items: duplicate.items.map((i) => ({
          productId: i.variant.productId,
          variantId: i.variantId,
          name: i.variant.product.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        total: duplicate.total,
        status: duplicate.status,
        address: duplicate.address,
        paymentMethod: duplicate.paymentMethod,
        createdAt: duplicate.createdAt.toISOString(),
        duplicate: true,
      });
    }

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        for (const item of itemData) {
          const v = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { stock: true },
          });
          if (!v) throw new Error(`variant_missing:${item.variantId}`);
          if (v.stock < item.quantity) {
            throw new Error(
              `insufficient_stock:${item.variantId}:have=${v.stock}:want=${item.quantity}`
            );
          }
        }

        for (const item of itemData) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              variantId: item.variantId,
              delta: -item.quantity,
              reason: "order_created",
            },
          });
        }

        return tx.order.create({
          data: {
            customerId,
            address,
            paymentMethod,
            total,
            status: "pending",
            items: { create: itemData },
          },
          include: {
            items: { include: { variant: { include: { product: true } } } },
          },
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith("insufficient_stock:")) {
        const parts = msg.split(":");
        return reply.status(409).send({
          error: "insufficient_stock",
          variantId: parts[1],
          have: Number(parts[2]?.replace("have=", "") ?? 0),
          want: Number(parts[3]?.replace("want=", "") ?? 0),
        });
      }
      if (msg.startsWith("variant_missing:")) {
        return reply.status(400).send({ error: msg });
      }
      app.log.error(err);
      return reply.status(500).send({ error: "order_creation_failed" });
    }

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