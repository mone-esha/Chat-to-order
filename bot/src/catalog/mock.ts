import type { CatalogClient } from "./types.js";
import type { Product, CreateOrder, Order } from "@chat-to-order/shared";

export class MockCatalogClient implements CatalogClient {
  async getProducts(): Promise<Product[]> {
    return [
      {
        id: "p1",
        name: "Red Shirt",
        price: 800,
        aliases: ["lal shirt", "red shirt", "lal genji"],
        variants: [
          { id: "v1", size: "M", color: "Red", stock: 5 },
          { id: "v2", size: "L", color: "Red", stock: 3 },
        ],
      },
      {
        id: "p2",
        name: "Blue Jeans",
        price: 1200,
        aliases: ["blue jeans", "jeans", "blue pant"],
        variants: [
          { id: "v3", size: "30", color: "Blue", stock: 2 },
          { id: "v4", size: "32", color: "Blue", stock: 4 },
          { id: "v5", size: "34", color: "Blue", stock: 1 },
        ],
      },
      {
        id: "p3",
        name: "Blue Panjabi",
        price: 1500,
        aliases: ["nil panjabi", "blue panjabi", "panjabi"],
        variants: [
          { id: "v6", size: "M", color: "Blue", stock: 3 },
          { id: "v7", size: "L", color: "Blue", stock: 2 },
        ],
      },
    ];
  }

  async createCustomer(payload: { phone: string; name?: string }) {
    return {
      id: `mock-customer-${payload.phone}`,
      phone: payload.phone,
      name: payload.name ?? null,
    };
  }

  async createOrder(payload: CreateOrder): Promise<Order> {
    console.log("🛠️ [MOCK API] Creating order:", payload);

    return {
      id: `mock-${Date.now()}`,
      customerId: payload.customerId,
      items: payload.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        name: "Mock Product",
        quantity: i.quantity,
        unitPrice: 500,
      })),
      total: payload.items.reduce((s, i) => s + i.quantity * 500, 0),
      status: "pending" as const,
      address: payload.address,
      paymentMethod: payload.paymentMethod,
      createdAt: new Date().toISOString(),
    };
  }
}