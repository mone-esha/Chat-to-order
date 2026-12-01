import type { Product } from "../../../shared/src/order.ts";

export interface CatalogClient {
  getProducts(): Promise<Product[]>;
}