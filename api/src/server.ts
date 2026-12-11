import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { authPlugin } from "./plugins/auth-plugin.js";
import { productRoutes } from "./routes/products.js";
import { customerRoutes } from "./routes/customers.js";
import { orderRoutes } from "./routes/orders.js";
import { orderListRoutes } from "./routes/order-list.js";

const PORT = Number(process.env.PORT ?? 3001);
const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.DASHBOARD_URL ?? "http://localhost:3000",
  credentials: true,
});

await app.register(cookie);
await app.register(authPlugin);

app.get("/health", async () => ({ ok: true }));

await app.register(productRoutes);
await app.register(customerRoutes);
await app.register(orderRoutes);
await app.register(orderListRoutes);

try {
  await app.listen({ port: PORT, host: "0.0.0.0" });
  app.log.info(`API listening on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}