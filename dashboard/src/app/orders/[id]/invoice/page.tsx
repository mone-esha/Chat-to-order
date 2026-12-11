import { fetchApi } from "@/lib/api";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";

type Order = {
  id: string;
  customerId: string;
  customer?: { id: string; phone: string; name: string | null };
  items: { productId: string; variantId: string; name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  total: number;
  status: string;
  address: string;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
};

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await fetchApi(`/orders/${id}`);
  if (res.status === 401) redirect("/login");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Failed to load order: ${res.status}`);

  const order: Order = await res.json();

  return (
    <div className="max-w-2xl mx-auto">
      <div className="print:hidden mb-6 flex justify-between items-center">
        <Link href={`/orders/${order.id}`} className="text-sm text-gray-500 hover:text-gray-900">
          ← Back to order
        </Link>
        <span className="text-xs text-gray-400">Ctrl+P to print or save as PDF</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-8 print:border-0 print:p-0 print:shadow-none">
        <div className="flex justify-between items-start border-b border-gray-200 pb-6 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-gray-900">Chat-to-Order</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Staff-generated invoice</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-gray-900">INVOICE</p>
            <p className="text-xs text-gray-500 font-mono">#{order.id.slice(0, 12)}</p>
            <p className="text-xs text-gray-500">
              {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-6 text-sm">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Customer</p>
            <p className="text-gray-900">{order.customer?.name ?? "—"}</p>
            <p className="text-gray-600">{order.customer?.phone ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Deliver to</p>
            <p className="text-gray-900 whitespace-pre-line">{order.address}</p>
          </div>
        </div>

        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b border-gray-300">
              <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase tracking-wide">Item</th>
              <th className="text-right py-2 text-xs font-medium text-gray-500 uppercase tracking-wide w-16">Qty</th>
              <th className="text-right py-2 text-xs font-medium text-gray-500 uppercase tracking-wide w-24">Unit</th>
              <th className="text-right py-2 text-xs font-medium text-gray-500 uppercase tracking-wide w-24">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.items.map((i, idx) => (
              <tr key={`${i.variantId}-${idx}`}>
                <td className="py-2 text-gray-900">{i.name}</td>
                <td className="py-2 text-right text-gray-700">{i.quantity}</td>
                <td className="py-2 text-right text-gray-700">{i.unitPrice.toLocaleString()}</td>
                <td className="py-2 text-right text-gray-900">{i.lineTotal.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-300">
              <td colSpan={3} className="pt-3 text-right text-sm font-medium text-gray-700">Total (BDT)</td>
              <td className="pt-3 text-right text-base font-semibold text-gray-900">{order.total.toLocaleString()}</td>
            </tr>
            <tr>
              <td colSpan={3} className="pt-1 text-right text-xs text-gray-500">Payment method</td>
              <td className="pt-1 text-right text-xs text-gray-700 uppercase">{order.paymentMethod}</td>
            </tr>
          </tfoot>
        </table>

        <p className="text-xs text-gray-400 text-center mt-8 border-t border-gray-100 pt-4">
          Thank you for your order · {order.status === "cancelled" ? "CANCELLED" : "Confirmed by merchant"}
        </p>
      </div>
    </div>
  );
}