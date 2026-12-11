import { fetchApi } from "@/lib/api";
import { redirect } from "next/navigation";
import Link from "next/link";

type OrderItem = {
  productId: string;
  variantId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type Order = {
  id: string;
  customerId: string;
  customer?: { id: string; phone: string; name: string | null };
  items: OrderItem[];
  total: number;
  status: string;
  address: string;
  paymentMethod: string;
  createdAt: string;
};

const COLUMNS: { key: string; label: string; accent: string }[] = [
  { key: "pending", label: "New", accent: "border-t-amber-400" },
  { key: "confirmed", label: "Processing", accent: "border-t-blue-400" },
  { key: "shipped", label: "Shipped", accent: "border-t-indigo-400" },
  { key: "delivered", label: "Delivered", accent: "border-t-emerald-400" },
];

function OrderCard({ order }: { order: Order }) {
  const customer = order.customer?.name ?? order.customer?.phone ?? "—";
  const items = order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ");
  const payment = order.paymentMethod.toUpperCase();

  return (
    <Link
      href={`/orders/${order.id}`}
      className="block bg-white border border-gray-200 rounded-lg p-3 hover:border-gray-300 hover:shadow-sm transition-all"
    >
      <div className="flex justify-between items-start mb-2">
        <span className="font-mono text-xs text-gray-500">#{order.id.slice(0, 6)}</span>
        <span
          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
            order.paymentMethod === "cod"
              ? "bg-gray-100 text-gray-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {payment}
        </span>
      </div>
      <p className="text-sm font-medium text-gray-900 leading-tight">{items}</p>
      <p className="text-xs text-gray-500 mt-1 truncate">{customer}</p>
      <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
        <span className="text-xs text-gray-500">{order.address.split(",")[0]}</span>
        <span className="text-sm font-semibold text-gray-900">
          ৳{order.total.toLocaleString()}
        </span>
      </div>
    </Link>
  );
}

export default async function BoardPage() {
  const res = await fetchApi("/orders");
  if (res.status === 401) redirect("/login");
  if (!res.ok) throw new Error(`Failed to load orders: ${res.status}`);

  const orders: Order[] = await res.json();

  const byStatus: Record<string, Order[]> = {};
  for (const col of COLUMNS) byStatus[col.key] = [];
  for (const o of orders) {
    if (byStatus[o.status]) byStatus[o.status].push(o);
  }

  const cancelled = orders.filter((o) => o.status === "cancelled");

  return (
    <div className="space-y-6 max-w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Order board</h1>
          <p className="text-sm text-gray-500 mt-1">
            {orders.length === 0
              ? "No orders yet"
              : `${orders.length} order${orders.length === 1 ? "" : "s"} across ${COLUMNS.length} stages`}
          </p>
        </div>
        <Link
          href="/orders"
          className="text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-md px-3 py-1.5 bg-white"
        >
          List view →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const list = byStatus[col.key] ?? [];
          const sum = list.reduce((s, o) => s + o.total, 0);
          return (
            <div
              key={col.key}
              className={`bg-gray-100 rounded-lg border-t-4 ${col.accent} flex flex-col min-h-[200px]`}
            >
              <div className="px-3 py-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-gray-900">{col.label}</h2>
                  <span className="text-xs bg-white text-gray-600 px-1.5 py-0.5 rounded-full font-medium">
                    {list.length}
                  </span>
                </div>
                <span className="text-xs text-gray-500 font-medium">
                  ৳{sum.toLocaleString()}
                </span>
              </div>
              <div className="px-2 pb-3 space-y-2 overflow-y-auto flex-1">
                {list.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">No orders</p>
                ) : (
                  list.map((o) => <OrderCard key={o.id} order={o} />)
                )}
              </div>
            </div>
          );
        })}
      </div>

      {cancelled.length > 0 && (
        <details className="bg-white border border-gray-200 rounded-lg">
          <summary className="px-4 py-3 text-sm text-gray-600 cursor-pointer hover:bg-gray-50">
            Cancelled ({cancelled.length})
          </summary>
          <div className="px-4 py-2 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
            {cancelled.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}