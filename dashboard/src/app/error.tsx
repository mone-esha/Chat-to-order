"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-md mx-auto mt-16 text-center">
      <div className="text-4xl mb-3" aria-hidden>⚠️</div>
      <h2 className="text-lg font-semibold text-gray-900">Something went wrong</h2>
      <p className="text-sm text-gray-500 mt-1">{error.message}</p>
      <button
        onClick={reset}
        className="mt-6 px-4 py-2 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800"
      >
        Try again
      </button>
    </div>
  );
}