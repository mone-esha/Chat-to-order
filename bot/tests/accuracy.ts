import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { extractOrder } from "../src/extract.js";
import type { ExtractedOrder } from "@chat-to-order/shared";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function normalize(data: any): any {
  if (!data) return null;
  const fixed = JSON.parse(JSON.stringify(data));
  
  const sizeMap: Record<string, string> = { "এল": "L", "এম": "M", "এস": "S", "এক্সএল": "XL", "এক্সএস": "XS" };
  
  fixed.items.forEach((item: any) => {
    if (item.size && sizeMap[item.size]) item.size = sizeMap[item.size];
    item.color = null;
    if (item.rawName) {
      item.rawName = item.rawName.replace(/^\d+(ta|ta\s+)?\s*/i, '').trim();
    }
  });

  const hasAddress = !!fixed.address;
  const hasPayment = !!fixed.paymentMethod;
  const hasItems = fixed.items.length > 0;
  
  const needsSizeButMissing = fixed.items.some((i: any) => 
    ["shirt", "jeans", "panjabi", "polo", "tshirt", "t-shirt"].some(kw => i.rawName?.toLowerCase().includes(kw)) && !i.size
  );

  fixed.missing = [];
  if (!hasItems) fixed.missing.push("items");
  if (!hasAddress) fixed.missing.push("address");
  if (!hasPayment) fixed.missing.push("paymentMethod");
  if (needsSizeButMissing) fixed.missing.push("size");

  fixed.missing.sort();
  return fixed;
}

async function main() {
  const casesPath = join(__dirname, "cases.json");
  const cases = JSON.parse(readFileSync(casesPath, "utf-8"));

  let passed = 0;
  let failed = 0;

  console.log(`\nRunning ${cases.length} test cases...\n`);

  for (const tc of cases) {
    process.stdout.write(`[${tc.id}/${cases.length}] "${tc.input.slice(0, 30)}..." `);
    
    try {
      const actual = await extractOrder(tc.input);
      const cleanActual = normalize(actual);
      const cleanExpected = normalize(tc.expected);

      if (JSON.stringify(cleanActual) === JSON.stringify(cleanExpected)) {
        console.log("✅");
        passed++;
      } else {
        console.log("❌");
        console.log(`   Expected: ${JSON.stringify(cleanExpected)}`);
        console.log(`   Actual:   ${JSON.stringify(cleanActual)}\n`);
        failed++;
      }
    } catch (err: any) {
      console.log(`❌ (CRASHED: ${err.message})`);
      failed++;
    }

    await sleep(10000);
  }

  console.log(`\n───────────────────────────────`);
  console.log(`Passed: ${passed} / ${cases.length}`);
  console.log(`Failed: ${failed} / ${cases.length}`);
  console.log(`Accuracy: ${((passed / cases.length) * 100).toFixed(1)}%`);
}

main().catch(console.error);