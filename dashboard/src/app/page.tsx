import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-gradient-to-b from-white to-gray-50">
      <div className="max-w-5xl mx-auto px-6 py-16 md:py-24">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4 text-sm text-gray-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Chat-to-Order · Order OS for chat sellers
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight leading-tight">
            Still managing orders through
            <br />
            <span className="text-gray-400">screenshots and spreadsheets?</span>
          </h1>
          <p className="text-lg text-gray-600 mt-6 max-w-2xl mx-auto">
            Chat-to-Order turns messy Telegram messages into organized orders,
            customers, and deliveries — in one clean dashboard.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
            <Link
              href="/login"
              className="bg-gray-900 text-white px-6 py-3 rounded-md text-sm font-medium hover:bg-gray-800"
            >
              Open dashboard →
            </Link>
            <span className="text-xs text-gray-500">
              Staff accounts created by admin
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <p className="text-xs font-medium text-red-600 uppercase tracking-wide mb-3">
              Before
            </p>
            <ul className="space-y-3 text-sm text-gray-600">
              <li className="flex gap-2">
                <span className="text-red-400">✕</span>
                Screenshots of DMs scattered in camera roll
              </li>
              <li className="flex gap-2">
                <span className="text-red-400">✕</span>
                Copy-paste into spreadsheets, order by order
              </li>
              <li className="flex gap-2">
                <span className="text-red-400">✕</span>
                No idea which orders shipped, which got cancelled
              </li>
            </ul>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <p className="text-xs font-medium text-emerald-600 uppercase tracking-wide mb-3">
              After
            </p>
            <ul className="space-y-3 text-sm text-gray-700">
              <li className="flex gap-2">
                <span className="text-emerald-500">✓</span>
                Every order in one board, sorted by stage
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-500">✓</span>
                Customer history and lifetime value
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-500">✓</span>
                Inventory auto-deducted, stock never goes negative
              </li>
            </ul>
          </div>
        </div>

        <div className="text-center mb-16">
          <h2 className="text-2xl font-semibold text-gray-900 mb-8">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                n: "1",
                title: "Customer messages",
                body: "A customer types their order in Telegram — in Bangla, Banglish, or English.",
              },
              {
                n: "2",
                title: "AI extracts the order",
                body: "The bot pulls out products, sizes, address, and payment. Asks a question if anything's unclear.",
              },
              {
                n: "3",
                title: "You track it",
                body: "Order lands on your board. Confirm, ship, deliver, or cancel. Stock updates automatically.",
              },
            ].map((s) => (
              <div key={s.n} className="text-left">
                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-semibold text-sm mb-3">
                  {s.n}
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{s.title}</h3>
                <p className="text-sm text-gray-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/login"
            className="inline-block bg-gray-900 text-white px-8 py-3 rounded-md text-sm font-medium hover:bg-gray-800"
          >
            Open dashboard →
          </Link>
          <p className="text-xs text-gray-500 mt-3">
            Built for Telegram · Messenger on the roadmap
          </p>
        </div>
      </div>
    </div>
  );
}