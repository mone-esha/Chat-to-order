import "dotenv/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../src/db.js";

const [email, password, name] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: tsx scripts/create-staff.ts <email> <password> [name]");
  process.exit(1);
}

// Script-only auth instance. Sign-up is enabled here because this instance
// is never mounted on the HTTP server — it only exists inside this process.
// The server's instance (`src/auth.ts`) keeps disableSignUp: true.
const scriptAuth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3001",
  emailAndPassword: { enabled: true, disableSignUp: false },
});

const res = await scriptAuth.api.signUpEmail({
  body: { email, password, name: name ?? "Staff" },
});

console.log("Created:", res.user.email);
process.exit(0);