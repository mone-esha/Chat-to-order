import { fetchApi } from "@/lib/api";
import { redirect } from "next/navigation";

type Variant = {
  id: string;
  size: string | null;
  color: string | null;
  price: number;
  stock: number;
};

type Product = {
  id: string;
  name: string;
  price: number;
  aliases: string[];
  variants: Variant[];
};

const LOW = 3;
const MED = 6;

function stockLevel(stock: number): "low" | "med" | "ok" {
  if (stock <= LOW) return "low";
  if (stock <= MED) return "med";
  return "ok";
}

function StockBadge({ stock }: { stock: number }) {
  const level = stockLevel(stock);
  const classes =
    level === "low"
      ? "bg-red-100 text-red-700 border-red-200"
      : level === "med"
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : "bg-emerald-100 text-emerald-700 border-emerald-200";
  return (
    <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded border ${classes}`}>
      {stock} in stock
    </span>
  );
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ low?: string }>;
}) {
  const { low } = await searchParams;
  const onlyLow = low === "1";

  const res = await fetchApi("/products");
  if (res.status === 401) redirect("/login");
  if (!res.ok) throw new Error(`Failed to load products: ${res.status}`);

  const products: Product[] = await res.json();

  const allVariants = products.flatMap((p) =>
    p.variants.map((v) => ({ product: p, variant: v }))
  );
  const lowCount = allVariants.filter((x) => x.variant.stock <= LOW).length;
  const totalStock = allVariants.reduce((s, x) => s + x.variant.stock, 0);

  const visibleProducts = onlyLow
    ? products
        .map((p) => ({ ...p, variants: p.variants.filter((v) => v.stock <= LOW) }))
        .filter((p) => p.variants.length > 0)
    : products;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">
            {products.length} products · {allVariants.length} variants · {totalStock} units on hand
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/inventory"
            className={`px-3 py-1.5 text-sm rounded border ${
              !onlyLow
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            }`}
          >
            All
          </a>
          <a
            href="/inventory?low=1"
            className={`px-3 py-1.5 text-sm rounded border ${
              onlyLow
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            }`}
          >
            Low stock
            {lowCount > 0 && (
              <span className="ml-2 inline-block bg-red-600 text-white text-xs px-1.5 rounded">
                {lowCount}
              </span>
            )}
          </a>
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
          <p className="text-gray-500">No products match this filter.</p>
          <a href="/inventory" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Show all products
          </a>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleProducts.map((p) =>
                p.variants.map((v, idx) => (
                  <tr key={v.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      {idx === 0 && (
                        <span className="font-medium text-gray-900">{p.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {[v.size && `Size ${v.size}`, v.color].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      ৳{v.price.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <StockBadge stock={v.stock} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}