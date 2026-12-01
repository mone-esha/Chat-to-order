import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';

const PORT = Number(process.env.PORT ?? 4000);

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.DASHBOARD_URL ?? 'http://localhost:3000',
  credentials: true,
});

await app.register(cookie);

app.get('/health', async () => ({ ok: true }));

try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
  app.log.info(`API listening on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}