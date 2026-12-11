import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireStaff } from "../guards.js";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

function serializeOrder(order: any) {
  return {
    id: order.id,
    customerId: order.customerId,
    customer: order.customer
      ? { id: order.customer.id, phone: order.customer.phone, name: order.customer.name }
      : undefined,
    items: order.items.map((i: any) => ({
      productId: i.variant.productId,
      variantId: i.variantId,
      name: i.variant.product.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    total: order.total,
    status: order.status,
    address: order.address,
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export async function orderListRoutes(app: FastifyInstance) {
  // GET /orders — list, newest first
  app.get("/orders", { preHandler: [requireStaff] }, async (request) => {
    const query = request.query as { status?: string; limit?: string };
    const where: any = {};
    if (query.status && ORDER_STATUSES.includes(query.status as OrderStatus)) {
      where.status = query.status;
    }
    const limit = Math.min(Number(query.limit ?? 50), 200);

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        customer: true,
        items: { include: { variant: { include: { product: true } } } },
      },
    });

    return orders.map(serializeOrder);
  });

  // GET /orders/:id — detail
  app.get("/orders/:id", { preHandler: [requireStaff] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { variant: { include: { product: true } } } },
      },
    });
    if (!order) {
      return reply.status(404).send({ error: "order_not_found" });
    }
    return serializeOrder(order);
  });

  // PATCH /orders/:id/status — change status; cancel restores stock
  app.patch("/orders/:id/status", { preHandler: [requireStaff] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { status?: string };
    const newStatus = body?.status;

    if (!newStatus || !ORDER_STATUSES.includes(newStatus as OrderStatus)) {
      return reply.status(400).send({
        error: "invalid_status",
        allowed: ORDER_STATUSES,
      });
    }

    let updated;
    try {
      updated = await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id },
          include: { items: true },
        });
        if (!order) {
          throw new Error("order_not_found");
        }
        if (order.status === newStatus) {
          throw new Error(`status_unchanged:${order.status}`);
        }
        if (order.status === "cancelled" && newStatus !== "cancelled") {
          throw new Error("cannot_reopen_cancelled_order");
        }

        // Restore stock when cancelling
        if (newStatus === "cancelled" && order.status !== "cancelled") {
          for (const item of order.items) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                variantId: item.variantId,
                delta: item.quantity,
                reason: "order_cancelled",
              },
            });
          }
        }

        return tx.order.update({
          where: { id },
          data: { status: newStatus },
          include: {
            customer: true,
            items: { include: { variant: { include: { product: true } } } },
          },
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === "order_not_found") {
        return reply.status(404).send({ error: "order_not_found" });
      }
      if (msg.startsWith("status_unchanged:")) {
        return reply.status(409).send({ error: "status_unchanged", current: msg.split(":")[1] });
      }
      if (msg === "cannot_reopen_cancelled_order") {
        return reply.status(409).send({ error: "cannot_reopen_cancelled_order" });
      }
      app.log.error(err);
      return reply.status(500).send({ error: "status_update_failed" });
    }

    return serializeOrder(updated);
  });
}