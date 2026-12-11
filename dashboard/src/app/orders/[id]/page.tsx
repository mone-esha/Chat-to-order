import { fetchApi } from "@/lib/api";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { StatusSelect } from "./status-select";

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

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await fetchApi(`/orders/${id}`);

  if (res.status === 401) redirect("/login");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Failed to load order: ${res.status}`);

  const order: Order = await res.json();

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <Link href="/orders" className="text-sm text-blue-600 hover:underline">
          ← Back to orders
        </Link>
        <Link
          href={`/orders/${order.id}/invoice`}
          className="text-sm bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded"
        >
          🖨 Invoice
        </Link>
      </div>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold font-mono">#{order.id.slice(0, 12)}</h1>
          <p className="text-sm text-gray-500">
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <StatusSelect orderId={order.id} current={order.status as any} />
      </div>

      <section className="mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Customer</h2>
        <div className="bg-white border rounded p-4 text-sm space-y-1">
          <div>
            <span className="text-gray-500">Name: </span>
            {order.customer?.name ?? "—"}
          </div>
          <div>
            <span className="text-gray-500">Phone: </span>
            {order.customer?.phone ?? "—"}
          </div>
          <div>
            <span className="text-gray-500">Address: </span>
            {order.address}
          </div>
          <div>
            <span className="text-gray-500">Payment: </span>
            <span className="uppercase">{order.paymentMethod}</span>
          </div>
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Items</h2>
        <table className="w-full text-sm border-collapse bg-white border rounded overflow-hidden">
          <thead>
            <tr className="border-b text-left bg-gray-50">
              <th className="py-2 px-3">Product</th>
              <th className="py-2 px-3 text-right">Qty</th>
              <th className="py-2 px-3 text-right">Unit price</th>
              <th className="py-2 px-3 text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={`${i.variantId}`} className="border-b last:border-0">
                <td className="py-2 px-3">{i.name}</td>
                <td className="py-2 px-3 text-right">{i.quantity}</td>
                <td className="py-2 px-3 text-right">
                  {i.unitPrice.toLocaleString()}
                </td>
                <td className="py-2 px-3 text-right">
                  {i.lineTotal.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t bg-gray-50">
              <td colSpan={3} className="py-2 px-3 text-right font-semibold">
                Total
              </td>
              <td className="py-2 px-3 text-right font-semibold">
                {order.total.toLocaleString()} BDT
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </main>
  );
}