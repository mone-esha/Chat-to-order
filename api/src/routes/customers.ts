import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireBotOrStaff } from "../guards.js";

const CreateCustomerSchema = z.object({
  phone: z.string().min(5),
  name: z.string().optional(),
});

export async function customerRoutes(app: FastifyInstance) {
  app.post("/customers", { preHandler: [requireBotOrStaff] }, async (request, reply) => {
    const parsed = CreateCustomerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }
    const { phone, name } = parsed.data;

    const customer = await prisma.customer.upsert({
      where: { phone },
      update: name ? { name } : {},
      create: { phone, name: name ?? null },
    });

    return reply.status(200).send({
      id: customer.id,
      phone: customer.phone,
      name: customer.name,
    });
  });
}