import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { authPlugin } from "./plugins/auth-plugin.js";
import { productRoutes } from "./routes/products.js";



const PORT = Number(process.env.PORT ?? 3001);

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.DASHBOARD_URL ?? 'http://localhost:3000',
  credentials: true,
});

await app.register(cookie);
await app.register(authPlugin);
await app.register(productRoutes);

app.get('/health', async () => ({ ok: true }));
app.listen({ port: 3001, host: "0.0.0.0" });

try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
  app.log.info(`API listening on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}