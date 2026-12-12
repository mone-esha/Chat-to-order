// Runs on every API start in production (see render.yaml).
// - Creates the first staff login if no user exists yet (needs STAFF_EMAIL + STAFF_PASSWORD).
// - Seeds sample products ONLY if the product table is empty (never wipes data).
import "dotenv/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { execSync } from "node:child_process";
import { prisma } from "../src/db.js";

const userCount = await prisma.user.count();
const email = process.env.STAFF_EMAIL;
const password = process.env.STAFF_PASSWORD;

if (userCount === 0 && email && password) {
  const scriptAuth = betterAuth({
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    secret: process.env.BETTER_AUTH_SECRET!,
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3001",
    emailAndPassword: { enabled: true, disableSignUp: false },
  });
  const res = await scriptAuth.api.signUpEmail({
    body: { email, password, name: process.env.STAFF_NAME ?? "Staff" },
  });
  console.log("[bootstrap] Created staff user:", res.user.email);
} else {
  console.log(`[bootstrap] staff user step skipped (users: ${userCount})`);
}

const productCount = await prisma.product.count();
if (productCount === 0) {
  console.log("[bootstrap] Seeding sample products...");
  execSync("npx prisma db seed --config prisma7.config.ts", { stdio: "inherit" });
} else {
  console.log(`[bootstrap] products already present (${productCount}), no seed`);
}

await prisma.$disconnect();
