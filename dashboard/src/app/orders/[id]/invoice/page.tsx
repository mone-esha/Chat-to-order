import { fetchApi } from "@/lib/api";
import { redirect, notFound } from "next/navigation";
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

export default async function InvoicePage({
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
    <main className="p-8 max-w-2xl mx-auto bg-white print:p-0 print:max-w-full">
      <div className="print:hidden mb-6 flex justify-between items-center">
        <Link
          href={`/orders/${order.id}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to order
        </Link>
        <span className="text-xs text-gray-500">
          Use Ctrl+P to print or save as PDF
        </span>
      </div>

      <div className="border-b pb-4 mb-6">
        <h1 className="text-2xl font-bold">INVOICE</h1>
        <p className="text-sm text-gray-500 font-mono">
          Order #{order.id.slice(0, 12)}
        </p>
        <p className="text-sm text-gray-500">
          Date: {new Date(order.createdAt).toLocaleDateString()}
        </p>
        <p className="text-sm text-gray-500">
          Status: <span className="uppercase">{order.status}</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6 text-sm">
        <div>
          <p className="font-semibold mb-1">Customer</p>
          <p>{order.customer?.name ?? "—"}</p>
          <p>{order.customer?.phone ?? "—"}</p>
        </div>
        <div>
          <p className="font-semibold mb-1">Delivery address</p>
          <p className="whitespace-pre-line">{order.address}</p>
        </div>
      </div>

      <table className="w-full text-sm border-collapse mb-6">
        <thead>
          <tr className="border-b-2 border-gray-800">
            <th className="text-left py-2">Item</th>
            <th className="text-right py-2 w-16">Qty</th>
            <th className="text-right py-2 w-28">Unit price</th>
            <th className="text-right py-2 w-28">Line total</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i, idx) => (
            <tr key={`${i.variantId}-${idx}`} className="border-b">
              <td className="py-2">{i.name}</td>
              <td className="text-right py-2">{i.quantity}</td>
              <td className="text-right py-2">{i.unitPrice.toLocaleString()}</td>
              <td className="text-right py-2">{i.lineTotal.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="text-right py-2 font-semibold">
              Total (BDT)
            </td>
            <td className="text-right py-2 font-bold text-lg">
              {order.total.toLocaleString()}
            </td>
          </tr>
          <tr>
            <td colSpan={3} className="text-right py-2 text-gray-600 text-sm">
              Payment method
            </td>
            <td className="text-right py-2 uppercase text-sm">
              {order.paymentMethod}
            </td>
          </tr>
        </tfoot>
      </table>

      <p className="text-xs text-gray-500 mt-8 text-center">
        Thank you for your order.
      </p>
    </main>
  );
}