import { ProductSchema, type Product } from "../../../shared/src/order.js";
import type { CatalogClient } from "./types.js";

function make(
  id: string, name: string, price: number, aliases: string[],
  color: string | null, sizeList: (string | null)[]
): Product {
  return {
    id, name, price, aliases,
    variants: sizeList.map((s, i) => ({
      id: `${id}-v${i + 1}`, size: s, color, stock: 10,
    })),
  };
}

const DATA: Product[] = [
  make("p1", "Red Shirt", 900, ["lal shirt", "red shirt", "লাল শার্ট"], "red", ["M", "L", "XL"]),
  make("p2", "Blue Jeans", 1500, ["blue jeans", "nil jeans", "jeans", "নীল জিন্স"], "blue", ["30", "32", "34"]),
  make("p3", "White T-Shirt", 600, ["white t-shirt", "sada t-shirt", "সাদা টি-শার্ট"], "white", ["M", "L", "XL"]),
  make("p4", "Black Cap", 350, ["black cap", "kalo cap", "কালো ক্যাপ"], "black", [null]),
  make("p5", "White Polo", 800, ["white polo", "sada polo", "সাদা পোলো"], "white", ["M", "L", "XL"]),
  make("p6", "Green Hoodie", 1800, ["green hoodie", "sobuj hoodie", "সবুজ হুডি"], "green", ["M", "L"]),
  make("p7", "Black Socks", 150, ["black socks", "kalo moja", "কালো মোজা"], "black", [null]),
  make("p8", "Maroon Shirt", 950, ["maroon shirt", "maroon er shirt"], "maroon", ["M", "L"]),
];

export class MockCatalogClient implements CatalogClient {
  async getProducts(): Promise<Product[]> {
    return ProductSchema.array().parse(DATA);
  }
}