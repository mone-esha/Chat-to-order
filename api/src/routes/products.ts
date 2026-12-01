import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireBotOrStaff } from "../guards.js";

export async function productRoutes(app: FastifyInstance) {
  app.get("/products", { preHandler: [requireBotOrStaff] }, async () => {
    const products = await prisma.product.findMany({
      include: {
        variants: { orderBy: { price: "asc" } },
        aliases: true,
      },
      orderBy: { name: "asc" },
    });

    return products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0,
      aliases: p.aliases.map((a) => a.alias),
      variants: p.variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        price: v.price,
        stock: v.stock,
      })),
    }));
  });
}