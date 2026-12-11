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
  updatedAt: string;
};

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    confirmed: "bg-blue-100 text-blue-800 border-blue-200",
    shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
    delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
    cancelled: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span
      className={`inline-block px-2 py-0.5 text-xs font-medium rounded border ${
        map[status] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status}
    </span>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
        {label}
      </p>
      <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

export default async function OrdersPage() {
  const res = await fetchApi("/orders");
  if (res.status === 401) redirect("/login");
  if (!res.ok) throw new Error(`Failed to load orders: ${res.status}`);

  const orders: Order[] = await res.json();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const pendingCount = orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed"
  ).length;
  const deliveredToday = orders.filter(
    (o) =>
      o.status === "delivered" && new Date(o.updatedAt).getTime() >= today.getTime()
  ).length;
  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);
  const uniqueCustomers = new Set(orders.map((o) => o.customerId)).size;

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500 mt-1">
          {orders.length === 0
            ? "No orders yet"
            : `${orders.length} order${orders.length === 1 ? "" : "s"} total`}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Pending" value={String(pendingCount)} hint="awaiting fulfilment" />
        <Stat label="Delivered today" value={String(deliveredToday)} />
        <Stat label="Customers" value={String(uniqueCustomers)} hint="unique buyers" />
        <Stat
          label="Revenue"
          value={`৳${totalRevenue.toLocaleString()}`}
          hint="excl. cancelled"
        />
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
          <div className="text-4xl mb-3" aria-hidden>
            📭
          </div>
          <p className="text-gray-900 font-medium">No orders yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Your first Telegram order will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/orders/${o.id}`}
                      className="font-mono text-blue-600 hover:underline"
                    >
                      #{o.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {o.customer?.name ?? o.customer?.phone ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900 font-medium">
                    ৳{o.total.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}