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

export default async function OrdersPage() {
  const res = await fetchApi("/orders");

  if (res.status === 401) {
    redirect("/login");
  }

  if (!res.ok) {
    throw new Error(`Failed to load orders: ${res.status}`);
  }

  const orders: Order[] = await res.json();

  return (
    <main className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <Link href="/inventory" className="text-sm text-blue-600 hover:underline">
          Inventory →
        </Link>
      </div>

      {orders.length === 0 ? (
        <p className="text-gray-500">No orders yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 px-2">Order</th>
                <th className="py-2 px-2">Customer</th>
                <th className="py-2 px-2">Items</th>
                <th className="py-2 px-2 text-right">Total (BDT)</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 px-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-2">
                    <Link href={`/orders/${o.id}`} className="text-blue-600 hover:underline font-mono">
                      {o.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="py-2 px-2">
                    {o.customer?.name ?? o.customer?.phone ?? "—"}
                  </td>
                  <td className="py-2 px-2">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                  </td>
                  <td className="py-2 px-2 text-right">{o.total.toLocaleString()}</td>
                  <td className="py-2 px-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        o.status === "cancelled"
                          ? "bg-red-100 text-red-700"
                          : o.status === "delivered"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-gray-500">
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}