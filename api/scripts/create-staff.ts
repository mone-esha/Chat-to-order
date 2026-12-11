import "dotenv/config";
import { auth } from "../src/auth.js";

const [email, password, name] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: tsx scripts/create-staff.ts <email> <password> [name]");
  process.exit(1);
}

const newUser = await auth.api.createUser({
  body: {
    email,
    password,
    name: name ?? "Staff",
    
  },
});

console.log("Created:", newUser.user.email);
process.exit(0);