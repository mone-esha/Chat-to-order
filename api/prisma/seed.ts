import { PrismaClient } from "@prisma/client";
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });



type SeedProduct = {
  name: string;
  aliases: string[];
  variants: { size?: string; color?: string; price: number; stock: number }[];
};

const products: SeedProduct[] = [
  {
    name: "Red Shirt",
    aliases: ["lal shirt", "লাল শার্ট", "red shirt", "red sart"],
    variants: [
      { size: "M", color: "Red", price: 900, stock: 10 },
      { size: "L", color: "Red", price: 950, stock: 8 },
    ],
  },
  {
    name: "Blue Jeans",
    aliases: ["blue jeans", "নীল জিন্স", "nil jeans", "blue pant"],
    variants: [
      { size: "32", color: "Blue", price: 1500, stock: 6 },
      { size: "34", color: "Blue", price: 1500, stock: 4 },
    ],
  },
  {
    name: "White Panjabi",
    aliases: ["white panjabi", "সাদা পাঞ্জাবি", "shada panjabi"],
    variants: [
      { size: "M", color: "White", price: 1800, stock: 5 },
      { size: "L", color: "White", price: 1900, stock: 3 },
    ],
  },
  {
    name: "Black T-Shirt",
    aliases: ["black tshirt", "কালো টি-শার্ট", "kalo tshirt", "black tee"],
    variants: [
      { size: "M", color: "Black", price: 600, stock: 12 },
      { size: "L", color: "Black", price: 650, stock: 9 },
    ],
  },
  {
    name: "Blue Shirt",
    aliases: ["blue shirt", "নীল শার্ট", "nil shirt"],
    variants: [
      { size: "M", color: "Blue", price: 1000, stock: 7 },
      { size: "L", color: "Blue", price: 1050, stock: 5 },
    ],
  },
  {
    name: "Kurta",
    aliases: ["kurta", "কুর্তা", "panjabi kurta"],
    variants: [
      { size: "M", color: "Beige", price: 1200, stock: 6 },
      { size: "L", color: "Beige", price: 1250, stock: 4 },
    ],
  },
  {
    name: "Saree",
    aliases: ["saree", "শাড়ি", "shari"],
    variants: [{ color: "Red", price: 2500, stock: 5 }],
  },
  {
    name: "Salwar Kameez",
    aliases: ["salwar kameez", "সালোয়ার কামিজ", "salwar"],
    variants: [
      { size: "M", color: "Green", price: 1600, stock: 5 },
      { size: "L", color: "Green", price: 1700, stock: 3 },
    ],
  },
  {
    name: "Denim Jacket",
    aliases: ["denim jacket", "ডেনিম জ্যাকেট", "jean jacket"],
    variants: [
      { size: "M", color: "Blue", price: 2200, stock: 4 },
      { size: "L", color: "Blue", price: 2300, stock: 3 },
    ],
  },
  {
    name: "Formal Shirt",
    aliases: ["formal shirt", "ফরমাল শার্ট", "office shirt"],
    variants: [
      { size: "M", color: "White", price: 1200, stock: 8 },
      { size: "L", color: "White", price: 1250, stock: 6 },
    ],
  },
  {
    name: "Casual Shirt",
    aliases: ["casual shirt", "ক্যাজুয়াল শার্ট"],
    variants: [
      { size: "M", color: "Grey", price: 950, stock: 7 },
      { size: "L", color: "Grey", price: 1000, stock: 5 },
    ],
  },
  {
    name: "Chino Pants",
    aliases: ["chino", "চিনো প্যান্ট", "chino pants"],
    variants: [
      { size: "30", color: "Khaki", price: 1400, stock: 5 },
      { size: "32", color: "Khaki", price: 1450, stock: 4 },
    ],
  },
  {
    name: "Lungi",
    aliases: ["lungi", "লুঙ্গি"],
    variants: [{ color: "Check", price: 500, stock: 15 }],
  },
  {
    name: "Hoodie",
    aliases: ["hoodie", "হুডি"],
    variants: [
      { size: "M", color: "Black", price: 1800, stock: 4 },
      { size: "L", color: "Black", price: 1850, stock: 3 },
    ],
  },
  {
    name: "Polo Shirt",
    aliases: ["polo", "পোলো শার্ট", "polo shirt"],
    variants: [
      { size: "M", color: "Navy", price: 900, stock: 6 },
      { size: "L", color: "Navy", price: 950, stock: 4 },
    ],
  },
  {
    name: "Shorts",
    aliases: ["shorts", "শর্টস", "half pant"],
    variants: [
      { size: "M", color: "Black", price: 700, stock: 9 },
      { size: "L", color: "Black", price: 750, stock: 7 },
    ],
  },
  {
    name: "Blazer",
    aliases: ["blazer", "ব্লেজার"],
    variants: [
      { size: "M", color: "Black", price: 3500, stock: 2 },
      { size: "L", color: "Black", price: 3600, stock: 2 },
    ],
  },
  {
    name: "Cotton Kurti",
    aliases: ["kurti", "কুর্তি", "cotton kurti"],
    variants: [
      { size: "M", color: "Pink", price: 1100, stock: 6 },
      { size: "L", color: "Pink", price: 1150, stock: 4 },
    ],
  },
  {
    name: "Three-Quarter Pants",
    aliases: ["three quarter", "থ্রি-কোয়ার্টার", "3/4 pant"],
    variants: [
      { size: "M", color: "Olive", price: 850, stock: 5 },
      { size: "L", color: "Olive", price: 900, stock: 3 },
    ],
  },
  {
    name: "Sandals",
    aliases: ["sandals", "স্যান্ডেল", "sandal"],
    variants: [
      { size: "40", color: "Brown", price: 1200, stock: 8 },
      { size: "42", color: "Brown", price: 1250, stock: 6 },
    ],
  },
];

async function main() {
  
  await prisma.orderItem.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productAlias.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();

  for (const p of products) {
    await prisma.product.create({
      data: {
        name: p.name,
        aliases: { create: p.aliases.map((alias) => ({ alias })) },
        variants: {
          create: p.variants.map((v) => ({
            size: v.size ?? null,
            color: v.color ?? null,
            price: v.price,
            stock: v.stock,
          })),
        },
      },
    });
  }

  console.log(`Seeded ${products.length} products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());