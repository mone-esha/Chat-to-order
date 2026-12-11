export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-40 bg-gray-200 rounded" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-gray-100 rounded-lg min-h-[200px] p-3 space-y-2">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="h-20 bg-white rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}