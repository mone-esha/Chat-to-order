export default function Loading() {
  return (
    <div className="space-y-6 max-w-3xl animate-pulse">
      <div className="h-4 w-24 bg-gray-200 rounded" />
      <div className="h-8 w-48 bg-gray-200 rounded" />
      <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-3">
        <div className="h-4 w-24 bg-gray-100 rounded" />
        <div className="h-16 bg-gray-100 rounded" />
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-3">
        <div className="h-4 w-16 bg-gray-100 rounded" />
        <div className="h-32 bg-gray-100 rounded" />
      </div>
    </div>
  );
}