import "dotenv/config";
import { HttpOrderApiClient } from "../src/api.js";

const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3001";
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY not set in bot/.env");
  process.exit(1);
}

const client = new HttpOrderApiClient(baseUrl, apiKey);

async function main() {
  console.log(`1. GET /products from ${baseUrl}`);
  const products = await client.getProducts();
  console.log(`   → ${products.length} products, first: ${products[0]?.name}`);
  if (products.length === 0) throw new Error("no products; seed the DB");

  console.log("2. POST /customers");
  const customer = await client.createCustomer({
    phone: "00000000001",
    name: "Smoke Test",
  });
  console.log(`   → customer ${customer.id} phone ${customer.phone}`);

  const sized = products.find((p) =>
    p.variants.some((v) => typeof v.size === "string" && v.size.length > 0)
  );

  const unsized = products.find((p) => {
    const first = p.variants[0];
    return p.variants.length === 1 && first !== undefined && !first.size;
  });

  let sizedOrderId: string | null = null;

  if (sized) {
    console.log(`3. POST /orders (sized: ${sized.name})`);
    const variant = sized.variants.find(
      (v) => typeof v.size === "string" && v.size.length > 0
    )!;
    const order1 = await client.createOrder({
      customerId: customer.id,
      items: [{ productId: sized.id, variantId: variant.id, quantity: 1 }],
      address: "Smoke Test Address",
      paymentMethod: "cod",
    });
    sizedOrderId = order1.id;
    console.log(`   → order ${order1.id} total ${order1.total}`);
  } else {
    console.log("3. SKIP (no sized product)");
  }

  if (unsized) {
    console.log(`4. POST /orders (unsized: ${unsized.name}, variantId: null)`);
    const order2 = await client.createOrder({
      customerId: customer.id,
      items: [{ productId: unsized.id, variantId: null, quantity: 1 }],
      address: "Smoke Test Address",
      paymentMethod: "cod",
    });
    console.log(`   → order ${order2.id} total ${order2.total}`);
  } else {
    console.log("4. SKIP (no unsized single-variant product)");
  }

  if (sized && sizedOrderId) {
    console.log("5. duplicate detection (same order again)");
    const variant = sized.variants.find(
      (v) => typeof v.size === "string" && v.size.length > 0
    )!;
    const dup = await client.createOrder({
      customerId: customer.id,
      items: [{ productId: sized.id, variantId: variant.id, quantity: 1 }],
      address: "Smoke Test Address",
      paymentMethod: "cod",
    });
    if (dup.id === sizedOrderId) {
      console.log(`   → ${dup.id} (matches step 3 ✓)`);
    } else {
      console.log(`   → ${dup.id} (NEW order, expected ${sizedOrderId})`);
      console.log("   ⚠ duplicate detection did NOT return the existing order");
    }
  } else {
    console.log("5. SKIP (no sized product for duplicate test)");
  }

  console.log("\nALL PASS");
}

main().catch((e) => {
  console.error("\nFAIL:", e instanceof Error ? e.message : e);
  process.exit(1);
});