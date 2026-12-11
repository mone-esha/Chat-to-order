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
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <Link href="/orders" className="text-sm text-gray-500 hover:text-gray-900">
          ← Orders
        </Link>
        <Link
          href={`/orders/${order.id}/invoice`}
          className="text-sm bg-white border border-gray-300 hover:bg-gray-50 px-3 py-1.5 rounded-md"
        >
          🖨 Print invoice
        </Link>
      </div>

      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 font-mono">
            #{order.id.slice(0, 12)}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <StatusSelect orderId={order.id} current={order.status as any} />
      </div>

      <section className="bg-white border border-gray-200 rounded-lg p-5">
        <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">
          Customer
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Name</dt>
            <dd className="text-gray-900">{order.customer?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="text-gray-900">{order.customer?.phone ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Delivery address</dt>
            <dd className="text-gray-900">{order.address}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Payment</dt>
            <dd className="text-gray-900 uppercase">{order.paymentMethod}</dd>
          </div>
        </dl>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-200">
          <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            Items
          </h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
              <th className="px-5 py-2">Product</th>
              <th className="px-5 py-2 text-right">Qty</th>
              <th className="px-5 py-2 text-right">Unit</th>
              <th className="px-5 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.items.map((i) => (
              <tr key={i.variantId}>
                <td className="px-5 py-3 text-gray-900">{i.name}</td>
                <td className="px-5 py-3 text-right text-gray-700">{i.quantity}</td>
                <td className="px-5 py-3 text-right text-gray-700">
                  {i.unitPrice.toLocaleString()}
                </td>
                <td className="px-5 py-3 text-right text-gray-900">
                  {i.lineTotal.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t border-gray-200">
            <tr>
              <td colSpan={3} className="px-5 py-3 text-right text-sm font-medium text-gray-700">
                Total
              </td>
              <td className="px-5 py-3 text-right text-base font-semibold text-gray-900">
                ৳{order.total.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  );
}