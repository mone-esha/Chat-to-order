import {
  Product,
  ProductSchema,
  CreateOrder,
  CreateOrderSchema,
  Order,
  OrderSchema,
} from "@chat-to-order/shared";

export interface OrderApiClient {
  getProducts(): Promise<Product[]>;
  createCustomer(payload: {
    phone: string;
    name?: string;
  }): Promise<{ id: string; phone: string; name: string | null }>;
  createOrder(payload: CreateOrder): Promise<Order>;
}

export class HttpOrderApiClient implements OrderApiClient {
  private baseUrl: string;
  private headers: Record<string, string>;

  constructor(baseUrl: string, apiKey?: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.headers = {
      "Content-Type": "application/json",
      ...(apiKey ? { "X-Bot-Key": apiKey } : {}),
    };
  }

  async getProducts(): Promise<Product[]> {
    const res = await fetch(`${this.baseUrl}/products`, { headers: this.headers });
    if (!res.ok) throw new Error(`GET /products failed: ${res.status}`);

    const raw = await res.json();
    const parsed = ProductSchema.array().safeParse(raw);
    if (!parsed.success) throw new Error("API /products returned invalid schema");
    return parsed.data;
  }

  async createCustomer(payload: {
    phone: string;
    name?: string;
  }): Promise<{ id: string; phone: string; name: string | null }> {
    const res = await fetch(`${this.baseUrl}/customers`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`POST /customers failed: ${res.status} — ${body}`);
    }

    return res.json();
  }

  async createOrder(payload: CreateOrder): Promise<Order> {
    const validated = CreateOrderSchema.safeParse(payload);
    if (!validated.success) throw new Error("Invalid order payload");

    const res = await fetch(`${this.baseUrl}/orders`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(validated.data),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`POST /orders failed: ${res.status} — ${body}`);
    }

    const raw = await res.json();
    const parsed = OrderSchema.safeParse(raw);
    if (!parsed.success) throw new Error("API /orders returned invalid schema");
    return parsed.data;
  }
}